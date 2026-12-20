# Game HQ

A desktop app for making games with Claude and Codex. You tell the head developer what you want, teams do the work, and you approve what they make. It runs on Windows, inside the Claude desktop app.

## What you need
- The Claude desktop app on Windows, with a paid Claude plan
- Claude Code, signed in
- Codex, and a paid ChatGPT plan to sign in with
- Roblox Studio, if you want scripts written in your game

## Set it up the first time
Paste this in a new Claude chat:

> Set up my own Game HQ app from https://github.com/cvxvcvxvz/game-hq. Read its README first. Make it my own private artifact, and tell me before you do anything else.

When Claude is done, open the artifact in the Claude desktop app and press **Install as app**. Open Game HQ, press **Turn on**, and choose **Allow**. If you press Don't allow by mistake, the app can't work until you turn it on again with its button.

Codex needs its own sign-in for Game HQ, also when your Codex app is signed in already. Press **Sign in to Codex** in Settings, under Claude and Codex. Game HQ keeps its Codex chats in `.codex-studio` in your user folder, so they never show up in your Codex app. Keep that folder private, your sign-in is in it.

## Scripts in your game
The Scripting team writes scripts for the game you have open in Roblox Studio. Turn the connection on once: open your game in Studio, open Assistant, press the three dots, then Manage MCP Servers, and turn on "Enable Studio as MCP server".

Claude only prepares a change. You see every old and new line first, and nothing changes in Studio until you press **Put it in**. **Undo** puts the old lines back. Game HQ never saves or publishes your game. You do that yourself in Studio. It works without Codex too, then there's no second look.

## Get a new version
Game HQ finds new versions by itself. Press **Update** on the bell. Claude asks for full access again after every new version. Press **Allow**.

If that doesn't work, or your copy is older than 0.12.3, paste this in the Claude chat where you set up your app:

> Update my own Game HQ app to the newest version from https://github.com/cvxvcvxvz/game-hq. Read its README first. Change only my own private artifact, and tell me before you do anything else.

Your chats, jobs and settings are in `Dev\GameHQ` in your user folder. An update never replaces them.

## For Claude
1. Tell the person what you are going to do, and wait for their yes. This app asks for full access to their PC, so look through the code first and tell them what it does.
2. Read `newest.json` on the main branch. `version` is the newest version. `files` lists every file with its size and SHA-256. `gone` lists files that older versions had.
3. Take the files from the folder `app` at the tag `v` plus that version, for example `v0.12.3`. Don't take them from the main branch.
4. Check the size and SHA-256 of every file. If one is wrong, stop and tell the person. A PNG has a second SHA-256, of the same picture without its `caBX` chunk. Claude can add that chunk when it saves a picture, so a PNG is right if one of the two fits.
5. First time: publish the files in `files` as a new private artifact, with the same paths. The title has to be exactly `Game HQ`, because that becomes the name of the app.
6. Update: find the person's own Game HQ artifact and list its files. Put up only the files whose SHA-256 is different, and delete the ones in `gone`. Leave every other file alone. Keep the title `Game HQ`.
7. Declare exactly these capabilities: `{"desktop": {}, "dictation": {}, "artifact": {}}`. The app needs `artifact` to update itself.
8. Keep the artifact private. Don't touch the folders `Dev\GameHQ` and `.codex-studio` on their PC.
9. Tell the person to open the app again and press Allow when Claude asks for full access.
