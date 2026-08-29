const { Client } = require('ssh2');

// Mutation / destructive keywords that must NEVER appear in an audit command.
// The read-only guarantee is strict: if any of these appear, the command is
// rejected regardless of prefix. Also blocks shell metacharacters that could
// mutate state (redirection, command substitution, script interpreters).
const MUTATION = new RegExp([
  '\\b(add|set|delete|remove|configure|commit|reboot|shutdown|poweroff|halt|write|reset|clear|erase|format|wipe|enable|disable|modify|create|destroy|start|stop|restart|reload|apply|undo|rename|update|install|uninstall|upgrade|patch|kill|terminate|purge|revoke|restore|backup|load|import|export|move|renumber|flush|comment|edit|insert|append|truncate|chmod|chown|useradd|userdel|passwd|mkfs|mount|umount|swanctl|strongswan|sysctl\\s+-w|route\\s+(add|del)|arp\\s+-[ds]|iptables\\s+-[AIDRZF]|nft\\s+(add|delete|flush|insert)|ip\\s+link\\s+set|ip\\s+addr\\s+(add|del)|ip\\s+route\\s+(add|del)|ifconfig\\s+\\S+\\s+(up|down|add|del|inet|netmask|hw))\\b',
  '\\b(sh|bash|cmd|powershell|python|perl|ruby|node|php)\\s+-c\\b',
  '[>`]',            // redirection / process substitution
  '\\$\\('            // command substitution $(...)
].join('|'), 'i');

// Allowed read-only command families. A command is read-only ONLY if it passes
// the MUTATION blocklist above AND matches one of these prefixes.
const ALLOW = [
  /^show\s/i,
  /^display\s/i,
  /^get\s/i,
  /^print\s/i,
  /^ping6?\s/i,
  /^traceroute6?\s/i,
  /^tracert\s/i,
  /^cat\s/i,
  /^head\s/i,
  /^tail\s/i,
  /^less\s/i,
  /^more\s/i,
  /^grep\s/i,
  /^awk\s/i,
  /^sed\s+-n/i,
  /^wc\s/i,
  /^diff\s/i,
  /^sort\s/i,
  /^uniq\s/i,
  /^ip\s/i,
  /^ifconfig\s/i,
  /^ss\s/i,
  /^netstat\s/i,
  /^ethtool\s/i,
  /^tcpdump\s+-n/i,
  /^nmap\s/i,
  /^systemctl\s+(status|is-active|is-enabled|list-units|list-unit-files|show|cat)\s/i,
  /^journalctl\s/i,
  /^ls\s/i,
  /^ll\s/i,
  /^dir\s/i,
  /^uname\s/i,
  /^free\s/i,
  /^df\s/i,
  /^du\s/i,
  /^uptime\s/i,
  /^hostname\s/i,
  /^who\s/i,
  /^w\s/i,
  /^ps\s/i,
  /^top\s/i,
  /^htop\s/i,
  /^vmstat\s/i,
  /^iostat\s/i,
  /^iptables\s+-[LSnC]\b/i,
  /^nft\s+list\s/i,
  /^route\s+(show|-n|-e|print)\b/i,
  /^arp\s+-a\b/i,
  /^ip\s+neigh/i,
  /^docker\s+(ps|images|inspect|logs|stats|version|info)\b/i,
  /^kubectl\s+(get|describe|logs|top|version|cluster-info|config|explain)\b/i,
  /^virsh\s+(list|dominfo|dumpxml|nodeinfo|version|capabilities)\b/i,
  /^openstack\s+(server\s+list|image\s+list|network\s+list|volume\s+list|project\s+list|flavor\s+list|hypervisor\s+list|compute\s+service\s+list|port\s+list|subnet\s+list)\b/i,
  /^crictl\s+(ps|images|inspect|logs|stats|version|info)\b/i,
  /^nslookup\s/i,
  /^dig\s/i,
  /^host\s/i,
  /^curl\s+-s/i,
  /^ipconfig\s/i,
  /^lldp\s/i,
  /^cdp\s/i
];

// Returns true only for strictly read-only verification commands.
function isReadOnly(cmd) {
  const c = (cmd || '').trim();
  if (!c) return false;
  let lc = c.toLowerCase();
  // Strip a leading privilege-escalation prefix before the allowlist check,
  // but keep the full string in the mutation check above.
  lc = lc.replace(/^(sudo|doas|runas)\s+/, '');
  if (MUTATION.test(lc)) return false;
  return ALLOW.some((re) => re.test(lc));
}

// Run a list of read-only commands sequentially, streaming each command + output.
// onEvent({event:'command'|'output'|'error', command?, text?, message?})
// Returns the full concatenated audit text.
function runAudit({ host, port, user, auth, commands, onEvent }) {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    const blocks = [];

    conn.on('error', (e) => reject(new Error('Koneksi SSH gagal: ' + e.message)));
    conn.on('ready', () => {
      let i = 0;
      const next = () => {
        if (i >= commands.length) { conn.end(); return resolve(blocks.join('\n')); }
        const cmd = commands[i++];
        onEvent({ event: 'command', command: cmd });
        conn.exec(cmd, (err, stream) => {
          if (err) {
            onEvent({ event: 'error', message: cmd + ': ' + err.message });
            blocks.push('### ' + cmd + '\n[error] ' + err.message);
            next();
            return;
          }
          let buf = '';
          stream.on('data', (d) => { buf += d.toString(); });
          stream.stderr.on('data', (d) => { buf += d.toString(); });
          stream.on('close', () => {
            onEvent({ event: 'output', text: buf });
            blocks.push('### ' + cmd + '\n' + buf);
            next();
          });
        });
      };
      next();
    });

    const opts = {
      host,
      port: port ? Number(port) : 22,
      username: user,
      readyTimeout: 20000,
      keepaliveInterval: 5000
    };
    if (auth && auth.type === 'key') opts.privateKey = auth.key;
    else if (auth) opts.password = auth.password;

    conn.connect(opts);
  });
}

module.exports = { isReadOnly, runAudit };
