# Halvane

A fictional crypto wallet for roleplay. Real coin names and live market prices, made-up balances. It holds no real funds, never asks for keys or recovery phrases, and never sends anything to a blockchain. A small DEMO mark stays on the balance and transaction screens.

## Folder structure

```
index.html              page shell
sw.js                   offline support
.nojekyll               tells GitHub Pages to serve files as they are
branding/               EVERYTHING you change to rebrand
  branding.js           name, logo file, two brand colours, version number
  manifest.webmanifest  Home Screen name for the installed app
  logo.svg              logo inside the app
  apple-touch-icon.png  iPhone Home Screen icon, 180 x 180
  icon-192.png          192 x 192
  icon-512.png          512 x 512
  favicon-32.png        browser tab icon
  icon-source.svg       editable original of the icon (not used by the app)
css/styles.css          design
js/brand.js             applies branding.js to the page
js/data.js              coin list and simulated fees
js/store.js             balances, history, saving on the device
js/market.js            live prices and the offline price copy
js/chart.js             charts
js/app.js               screens, Send, Receive, Exchange, editing
js/qrcode.js            QR library (MIT)
coins/                  20 coin logos (cryptocurrency-icons, CC0)
fonts/                  Manrope font (Open Font License)
```

Keep this structure exactly. `index.html` must sit at the top level of the repository.

## Publish on GitHub Pages from Windows

1. Right-click the zip, choose **Extract All**, and open the `halvane-wallet` folder.
2. On github.com choose **+ > New repository**. Give it a name and make it **Public** (Pages on private repositories needs a paid plan). Tick **Add a README file** and create it.
3. Choose **Add file > Upload files**.
4. Select everything *inside* `halvane-wallet` (Ctrl+A) and drag it onto the page. Drag the contents, not the folder itself.
5. Check that names such as `branding/branding.js` and `js/app.js` are listed, then choose **Commit changes**.
6. Go to **Settings > Pages**. Under **Build and deployment** choose **Deploy from a branch**, then branch **main**, folder **/ (root)**, and **Save**.
7. Wait a minute or two. The address is `https://YOUR-NAME.github.io/REPOSITORY-NAME/`.

## Install on iPhone

1. Open that address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**. If you don't see it, scroll the list or tap **More**.
3. If there is an **Open as Web App** switch, leave it on. Tap **Add**.
4. Open it from the Home Screen once while online, so prices and files are saved for offline use.

Set your balances in the installed app. Safari and the Home Screen app can keep separate data.

## Change the branding

Only the `branding` folder changes. The wallet code stays untouched.

| To change | Do this |
|---|---|
| Name | Edit `name` in `branding.js`, and `name` and `short_name` in `manifest.webmanifest`. Keep it to about 12 characters so iPhone doesn't cut it off. |
| Home Screen icon | Replace `apple-touch-icon.png` (180), `icon-192.png` (192) and `icon-512.png` (512). Keep the file names. Use square images with no transparency and no rounded corners, because iPhone rounds them. Replace `favicon-32.png` too for the browser tab. |
| Logo inside the app | Replace `logo.svg`. For a PNG, add it to the folder and change `logo` in `branding.js`. A light logo on a transparent background works best. |
| Colours | Edit `primaryColor` and `secondaryColor` in `branding.js`. Buttons use white text, so choose medium or dark colours. |

Then **raise `version` in `branding.js` by 1**, every time. This tells installed copies to download the new files.

If the two names don't match, Settings in the app shows a "Branding check" message.

### Redeploy

1. In your repository open the `branding` folder.
2. For text files, open the file, choose the pencil, edit, and **Commit changes**. For images choose **Add file > Upload files** while inside `branding`; files with the same name are replaced.
3. Wait until the **Actions** tab shows a green tick.
4. Close and reopen the app. If the old look is still there, close and reopen it once more.

### Refresh the iPhone icon and name

The name, logo and colours *inside* the app update by themselves. The **Home Screen icon and the name under it** are normally copied when you add the app, so they can stay old:

1. **Removing the app can erase your balances and history.** Note down anything you want to keep.
2. Press and hold the icon, choose **Remove App** (or **Delete Bookmark**), and confirm.
3. Open the address in Safari and reload it.
4. **Share > Add to Home Screen** again.

If Safari still shows the old icon, close the tab, wait a few minutes and reload. As a last resort, clear this site under Settings > Apps > Safari > Advanced > Website Data (on older iOS, Settings > Safari > Advanced).

## Other changes

If you edit files outside `branding`, raise `APP_VERSION` in `sw.js` by 1, otherwise installed copies keep the old files.

## Good to know

- Prices come from CoinGecko's free public service, refreshed every minute while the app is open. It limits requests; when it is busy the app shows the last saved prices and their time.
- 1M and 1Y charts work offline only after you have opened them once online.
- The portfolio chart shows what your *current* balances would have been worth in the past.
- A simulated Send or Exchange shows as Pending for a few seconds, then completes.
- Editing or deleting history never changes balances. When adding an entry, you can choose to update the balance too.
