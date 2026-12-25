// The duck's window. Run by ./duck with osascript, so there's nothing to compile.
// Reads <dir>/state: first line is the state, the rest is what the duck says.
ObjC.import('Cocoa');
ObjC.import('WebKit');

ObjC.bindFunction('kill', ['int', ['int', 'int']]);

const IDLE_LIMIT = 15 * 60;

function read(path) {
  const s = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, $());
  return s.isNil() ? null : s.js;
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
  panel.ignoresMouseEvents = true;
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

  let last = null, since = Date.now();
  for (;;) {
    const raw = read(dir + '/state');
    if (raw !== last) {
      last = raw;
      since = Date.now();
      const cut = raw === null ? -1 : raw.indexOf('\n');
      const state = raw === null ? 'bye' : cut < 0 ? raw : raw.slice(0, cut);
      const text = cut < 0 ? '' : raw.slice(cut + 1);
      web.evaluateJavaScriptCompletionHandler(`show(${JSON.stringify(state)}, ${JSON.stringify(text)})`, () => {});
      if (state === 'bye') { wait(1.3); return; }
    }
    const idle = (Date.now() - since) / 1000;
    const owner = parseInt(read(dir + '/owner'), 10);
    const orphaned = owner > 1 && $.kill(owner, 0) !== 0;
    if (orphaned || idle > IDLE_LIMIT || (/^(solved|done)/.test(last) && idle > 6)) {
      web.evaluateJavaScriptCompletionHandler(`show('bye')`, () => {});
      wait(1.3);
      return;
    }
    wait(0.2);
  }
}
