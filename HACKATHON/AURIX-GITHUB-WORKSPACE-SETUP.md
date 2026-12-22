# AURIX GitHub workspace setup

The in-game GitHub workspace action is disabled until a GitHub App is installed and the server deployment is configured.

## Create a narrowly scoped GitHub App

Create the App in GitHub Settings → Developer settings → GitHub Apps.

Required repository permissions:
- Contents: Read and write
- Pull requests: Read and write\n- Checks: Read (to inspect CI status and diagnostics)
- Metadata: Read (GitHub requires this)

Subscribe to no webhooks for the current pull-request creation flow. Install the App only on the HACKATHON repository, not every repository in the account.

Record:
- App ID
- Installation ID for the HACKATHON repository
- Private key PEM downloaded from the App settings

## Configure server deployment secrets

Set these variables in the server host's secret/environment settings. Do not put them in the Godot client, a public repository file, or a chat message.

- `AURIX_GITHUB_APP_ID`
- `AURIX_GITHUB_INSTALLATION_ID`
- `AURIX_GITHUB_PRIVATE_KEY` (PEM; preserve newlines or encode them as literal `\\n`)
- `AURIX_GITHUB_REPOSITORY` (for example, `owner/repository`)
- `AURIX_GITHUB_BASE_BRANCH` (optional; defaults to `main`)

Restart the server after saving the secrets.

## Verify

Open the server's `/ai/status` endpoint. The `workspace.enabled` field should be `true` and the repository should match the intended project.

In HACKATHON:
1. Sign in and join an active room.
2. Select the Code specialist in the single AURIX chat.
3. Ask AURIX to build a small supported game UI or visual helper.
4. Review the generated workspace draft and choose **APPROVE & SAVE TO ROOM**.
5. Choose **SEND APPROVED CODE TO GITHUB**.

AURIX opens a **draft pull request**. It does not merge or deploy the change. Review the diff and wait for repository CI before a maintainer merges it. A merged change requires a fresh verified game build before players receive it.

## Current boundaries

- Workspace drafts are limited to GDScript UI preview files under `game/scripts/aurix_generated/`. AURIX can add a new file or revise an existing generated feature file. Each script must extend `RefCounted` and implement `build_preview() -> Control`.
- Existing game files, server code, project settings, authentication and networking are not writable through this first workspace version.
- Generated code is never executed by the live game server. After a draft PR is reviewed and merged into a future build, a player can explicitly select the merged UI feature and preview it in the AURIX panel. It cannot access the live match or modify gameplay state.
- The path/API validator is a guardrail, not a substitute for code review or CI.
