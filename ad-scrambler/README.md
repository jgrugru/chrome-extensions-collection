# Ad Scrambler

Runs occasional Google searches for a made-up persona (a Montana taxidermist who plays bagpipes and is restoring a houseboat) to add noise to your ad-interest profile. Built for Zen/Firefox (Firefox 140+). It should also load in Chrome, but that is untested.

## Load in Zen

Temporary (gone when Zen quits):

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and pick `ad-scrambler/manifest.json`.

Permanent, either:

- Get it signed by Mozilla as an **unlisted** add-on on addons.mozilla.org, then install the signed `.xpi`.
- Or set `xpinstall.signatures.required` to `false` in `about:config`, zip the files inside `ad-scrambler/` (not the folder itself) and use `about:addons` > gear > **Install Add-on From File**. This allows any unsigned add-on. Zen is built without mandatory signing, so the setting is honored, but this install has not been tried.

It starts by itself on install, reload and every browser start; the first search comes 10 to 20 minutes later. The popup has **Search Now** and **Pause** (a pause lasts until you resume or the browser restarts). A temporary add-on is gone after quitting, so only a permanent install starts again on its own. Be signed in to Google in Zen, otherwise the searches do not reach your profile.

## Behavior and limits

- One search every 10 to 20 minutes at random, skipped if you have been away for 5 minutes. Missed runs are not made up. Search Now ignores the away check.
- Firefox may not report a locked screen, so a search can still run in the first 5 minutes after locking.
- The search opens in an inactive tab and is closed after 20 to 40 seconds, only if it still shows that search. If the browser restarts in between, the tab is left alone and may come back hidden (see the hidden tabs list).
- The tab is hidden with `tabs.hide`. The first time, the browser tells you it hid a tab. Zen 1.26b has a reported bug where hidden tabs still show dimmed in the sidebar ([zen-browser/desktop#17213](https://github.com/zen-browser/desktop/issues/17213), closed; the fixing release is not confirmed).
- Never uses private windows. Searches only: no clicking, no forms, no CAPTCHA solving, no cookies. If Google shows its `/sorry/` page, it stops for 24 hours (also across restarts), then resumes by itself.
- Automated searches may violate Google's Terms of Service, can trigger CAPTCHAs, and could affect your account. Use at your own risk. The effect on your ad profile is not guaranteed.

## Permissions

`alarms` (timing), `storage` (settings), `idle` (away check), `tabHide`, and access to `www.google.com` to check the tab still shows our search.

## Tests

    node --test ad-scrambler/test.mjs

## Persona

Edit `persona.json` and reload the extension.
