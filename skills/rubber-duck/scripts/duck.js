// The duck's window. Run by ./duck with osascript, so there's nothing to compile.
// Reads <dir>/state: first line is the state, the rest is what the duck says.
ObjC.import('Cocoa');
ObjC.import('WebKit');

ObjC.import('CoreGraphics');
ObjC.bindFunction('kill', ['int', ['int', 'int']]);
ObjC.bindFunction('AudioObjectGetPropertyData', ['int', ['unsigned int', 'void *', 'unsigned int', 'void *', 'void *', 'void *']]);

const IDLE_LIMIT = 15 * 60;

function read(path) {
  const s = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, $());
  return s.isNil() ? null : s.js;
}

// 32-bit numbers laid out in memory, for the C call below.
function words(...numbers) {
  const data = $.NSMutableData.dataWithLength(numbers.length * 4), bytes = data.mutableBytes;
  numbers.forEach((n, i) => { for (let b = 0; b < 4; b++) bytes[i * 4 + b] = (n >>> (8 * b)) & 255; });
  return data;
}

function audioProperty(object, name) {
  const code = s => [...s].reduce((n, c) => n * 256 + c.charCodeAt(0), 0);
  const address = words(code(name), code('glob'), 0), size = words(4), value = words(0);
  if ($.AudioObjectGetPropertyData(object, address.mutableBytes, 0, null, size.mutableBytes, value.mutableBytes) !== 0) return 0;
  const v = value.mutableBytes;
  return (v[0] | (v[1] << 8) | (v[2] << 16) | (v[3] << 24)) >>> 0;
}

// Whether any app is using the default mic. This doesn't record or need permission.
function micOn() {
  return audioProperty(audioProperty(1, 'dIn '), 'gone') !== 0;
}

// Seconds since the last key press, never which key. Only counts while your terminal is in front.
const env = $.NSProcessInfo.processInfo.environment.js;
const terminal = env.TMUX || !env.__CFBundleIdentifier ? null : env.__CFBundleIdentifier.js;
function typing() {
  if ($.CGEventSourceSecondsSinceLastEventType(0, 10) > 0.9) return false;
  const front = $.NSWorkspace.sharedWorkspace.frontmostApplication;
  return !terminal || (!front.isNil() && front.bundleIdentifier.js === terminal);
}

// Quiet while the mic is on, so the duck never ends up in your dictation.
const sounds = {};
function sound(here, name) {
  if (!env.RUBBER_DUCK_QUIET && !micOn()) {
    sounds[name] = sounds[name] || $.NSSound.alloc.initWithContentsOfFileByReference(`${here}/sounds/${name}.m4a`, true);
    sounds[name].stop;
    sounds[name].play;
  }
}

// Says it out loud with whatever command is in RUBBER_DUCK_VOICE. The text goes in on stdin.
let voice = null;
const speaking = () => voice !== null && voice.running;
function hush() { if (speaking()) voice.terminate; }
function speak(dir, text) {
  hush();
  if (!env.RUBBER_DUCK_VOICE || env.RUBBER_DUCK_QUIET || micOn()) return false;
  $(text.replace(/_/g, ' ').replace(/\(\)/g, '')).writeToFileAtomicallyEncodingError(dir + '/speech', true, $.NSUTF8StringEncoding, null);
  voice = $.NSTask.alloc.init;
  voice.launchPath = '/bin/sh';
  voice.arguments = $(['-c', 'exec ' + env.RUBBER_DUCK_VOICE.js]);
  voice.standardInput = $.NSFileHandle.fileHandleForReadingAtPath(dir + '/speech');
  voice.launch;
  return true;
}

// What another tool last told us with `duck hear`, if that was recent.
const HEARD_FOR = 10;
function told(dir) {
  const file = $.NSFileManager.defaultManager.attributesOfItemAtPathError(dir + '/heard', null);
  if (file.isNil() || -file.fileModificationDate.timeIntervalSinceNow > HEARD_FOR) return null;
  return (read(dir + '/heard') || '').trim();
}

function run(argv) {
  const [here, dir] = argv;
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  app.finishLaunching;

  const area = $.NSScreen.screens.objectAtIndex(0).visibleFrame;
  const w = 380, h = 460;
  const frame = $.NSMakeRect(area.origin.x + area.size.width - w - 8, area.origin.y + 6, w, h);
  const nonactivating = 1 << 7;
  const panel = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer(frame, nonactivating, $.NSBackingStoreBuffered, false);
  panel.opaque = false;
  panel.backgroundColor = $.NSColor.clearColor;
  panel.hasShadow = false;
  panel.level = $.NSFloatingWindowLevel;
  panel.hidesOnDeactivate = false;
  panel.ignoresMouseEvents = true; // except while the mouse is on the duck, see below
  panel.becomesKeyOnlyIfNeeded = true;
  panel.collectionBehavior = (1 << 0) | (1 << 8); // every space, and over full screen apps

  const web = $.WKWebView.alloc.initWithFrameConfiguration($.NSMakeRect(0, 0, w, h), $.WKWebViewConfiguration.alloc.init);
  web.setValueForKey(false, 'drawsBackground');
  web.loadHTMLStringBaseURL(read(here + '/duck.html'), $());
  panel.contentView = web;
  panel.orderFrontRegardless;

  // Pump window events too, or macOS treats the window as hidden and the animations never run.
  const wait = s => {
    const until = $.NSDate.dateWithTimeIntervalSinceNow(s);
    while (until.timeIntervalSinceNow > 0) {
      const event = app.nextEventMatchingMaskUntilDateInModeDequeue($.NSEventMaskAny, until, $.NSDefaultRunLoopMode, true);
      if (!event.isNil()) app.sendEvent(event);
    }
  };
  while (web.title.js !== 'duck') wait(0.05); // set at the end of duck.html

  const js = code => web.evaluateJavaScriptCompletionHandler(code, () => {});
  let last = null, since = Date.now(), heard = false, petting = false, wasDown = false, lastX = 0, lastY = 0, squeaked = 0;
  for (;;) {
    const raw = read(dir + '/state');
    if (raw !== last) {
      last = raw;
      since = Date.now();
      const cut = raw === null ? -1 : raw.indexOf('\n');
      const state = raw === null ? 'bye' : cut < 0 ? raw : raw.slice(0, cut);
      const text = cut < 0 ? '' : raw.slice(cut + 1);
      js(`show(${JSON.stringify(state)}, ${JSON.stringify(text)})`);
      hush();
      const spoke = text && speak(dir, text);
      if (!spoke && (state === 'say' || state === 'done')) sound(here, 'ask');
      if (state === 'solved') sound(here, 'solved');
      if (state === 'bye') {
        sound(here, 'leave');
        wait(1.5);
        if (read(dir + '/state') === last) return;
        continue; // called back on the way out
      }
    }
    const idle = (Date.now() - since) / 1000;
    const owner = parseInt(read(dir + '/owner'), 10);
    const orphaned = owner > 1 && $.kill(owner, 0) !== 0;
    if (orphaned || idle > IDLE_LIMIT || (/^(solved|done)/.test(last) && idle > 6 && !speaking())) {
      hush();
      if (idle <= IDLE_LIMIT) sound(here, 'leave');
      js(`show('bye')`);
      wait(1.5);
      if (orphaned || read(dir + '/state') === last) return;
      continue;
    }
    // A tool that can hear you knows when you pause. Without one, all we have is whether the mic is on.
    const mic = micOn(), heardByTool = told(dir);
    const active = heardByTool ? heardByTool === 'talking' : mic || typing();
    const spoken = mic && !heardByTool;
    if (mic || heardByTool === 'talking') hush();
    if (speaking()) js('talk()');
    if (active) since = Date.now();
    if (active || heard) js(`hear(${active}, ${spoken})`);
    heard = active;

    // Two circles, roughly its head and body. Clicks anywhere else go to whatever is behind.
    const mouse = $.NSEvent.mouseLocation, x = mouse.x - frame.origin.x, y = mouse.y - frame.origin.y;
    if (x !== lastX || y !== lastY) { js(`mouse(${x - 246}, ${y - 152})`); lastX = x; lastY = y; }
    const near = x > 100 && x < w && y > 0 && y < 260;
    const over = Math.hypot(x - 246, y - 152) < 58 || Math.hypot(x - 252, y - 74) < 66;
    if (panel.ignoresMouseEvents == over) panel.ignoresMouseEvents = !over;
    const down = ($.NSEvent.pressedMouseButtons & 1) === 1;
    if (over && down && (petting || !wasDown)) {
      js(`pet(${(x - 246) / 58})`);
      if (!petting || Date.now() - squeaked > 1100) { sound(here, 'pet' + (1 + Math.floor(Math.random() * 3))); squeaked = Date.now(); }
      petting = true;
      since = Date.now();
    } else petting = false;
    wasDown = down;
    wait(near ? 0.04 : 0.12);
  }
}
