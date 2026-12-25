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

On a Mac, a duck shows up in the corner of your screen and asks its questions in a speech bubble. It waits while you type and leaves once you've got it. Clicks go straight through it, so it won't get in your way.

There's nothing extra to install. It runs from a small script in `skills/rubber-duck/scripts`. On other systems the skill works the same, just without the duck.

Don't want it on screen? Set `RUBBER_DUCK_HIDE=1`.

## License

MIT
