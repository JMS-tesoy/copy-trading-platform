# Compiled Expert Advisors

This folder should contain the compiled .ex5 files:

- CopyTrade_Master.ex5
- CopyTrade_Follower.ex5

## How to Compile

1. Open MetaEditor (press F4 in MetaTrader 5)
2. Open the source file from `source-code/expert-advisors/`
3. Press F7 to compile
4. Copy the resulting .ex5 file here

## Important

- Never distribute the .mq5 source files
- Only share the compiled .ex5 files
- The .ex5 files are encrypted and cannot be decompiled

## Compilation Commands (if using command line)

```bash
# Path to MetaEditor (adjust for your installation)
METAEDITOR="C:\Program Files\MetaTrader 5\metaeditor64.exe"

# Compile Master EA
"$METAEDITOR" /compile:"source-code\expert-advisors\Master\CopyTrade_Master.mq5"

# Compile Follower EA  
"$METAEDITOR" /compile:"source-code\expert-advisors\Follower\CopyTrade_Follower.mq5"
```

After compilation, copy the .ex5 files to this folder for distribution.
