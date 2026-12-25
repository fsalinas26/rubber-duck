# rubber-duck

<img src="https://cdn.jsdelivr.net/gh/fsalinas26/rubber-duck@ec31612d7c4e9393dce14f6d019365c1ed1febeb/assets/banner.png" alt="A rubber duck next to a terminal where /rubber-duck answers a bug report with a question">

A Claude Code skill for rubber duck debugging. You explain the bug, Claude asks questions, and it doesn't give you the answer unless you ask for it.

Rubber ducking is the old trick of explaining your code out loud to a rubber duck. Somewhere in the middle you hear yourself say something that isn't true, and that's the bug. This duck can also read your code, so when what you say doesn't match what's there, it asks you about that part.

## Install

```
npx skills add fsalinas26/rubber-duck -g -a claude-code
```

Or copy it in by hand:

```
git clone https://github.com/fsalinas26/rubber-duck
mkdir -p ~/.claude/skills
cp -r rubber-duck/skills/rubber-duck ~/.claude/skills/
```

Or as a plugin, from inside Claude Code:

```
/plugin marketplace add fsalinas26/rubber-duck
/plugin install rubber-duck@rubber-duck
```

Plugin skills are namespaced, so that version runs as `/rubber-duck:rubber-duck`.

## Use

```
/rubber-duck my retry loop only ever runs once
```

Then talk it through. It asks one question at a time.

Say "just tell me" whenever you're done and it'll give you the answer.

It only starts when you type the command, so it won't jump in while you're trying to get something else done.

## The duck

On a Mac, a 3D duck shows up in the corner of your screen and asks its questions in a speech bubble. It looks at you while you type or have your mic on, nods when you stop, watches your cursor, and falls asleep if you ignore it. When you find the bug it throws confetti and leaves.

You can pet it. It squeaks.

There's nothing extra to install. It runs from a few small files in `skills/rubber-duck/scripts`. It checks how long ago you last pressed a key and whether your mic is in use. It can't see what you type and it doesn't record anything. On other systems the skill works the same, just without the duck.

Don't want it on screen? Set `RUBBER_DUCK_HIDE=1`. To keep the duck but mute it, set `RUBBER_DUCK_QUIET=1`.

The sounds are CC0: [squeaks](https://opengameart.org/content/squeak-toy-sounds), [pop](https://opengameart.org/content/pop-sounds), [splash](https://opengameart.org/content/6-short-water-splashes).

## Give it a voice

Set `RUBBER_DUCK_VOICE` to any command that reads text from stdin and says it. Macs come with one:

```
export RUBBER_DUCK_VOICE="say"
```

Want your own voice model? Put it in a script and use that instead. If you start talking, the duck stops.

## Talk to it

Any dictation app that types into your terminal works. The duck can only see that your mic is on, so it nods along every few seconds. If your tool knows when you're talking, have it tell the duck and you'll get real nods when you pause:

```
~/.claude/skills/rubber-duck/scripts/duck hear talking
~/.claude/skills/rubber-duck/scripts/duck hear paused
```

Send `talking` again at least every 10 seconds while someone's still going. The duck never touches your audio.

## License

MIT
