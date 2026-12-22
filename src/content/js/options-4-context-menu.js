/**
 * Build the context menu tab
 * @param {Setting} settings The current settings object
 */
var initialiseContextMenuForm = function (settings) {
    const card = $('<div class="rounded-lg bg-white/5 border border-slate-700 shadow overflow-hidden"></div>');
    const header = $('<div class="flex items-center gap-3 px-4 py-3 border-b border-slate-700"></div>')
        .append($('<i class="fa-solid fa-mouse-pointer text-indigo-400"></i>'))
        .append($('<h3 class="font-semibold text-base m-0">Context menu</h3>'));
    const body = $('<div class="p-4 space-y-4 text-sm"></div>');

    if (browser.contextMenus) {
        const row = $('<div class="flex items-start justify-between gap-4"></div>')
            .append($('<div class="flex-1"></div>')
                .append($('<label for="toggle-context-menu" class="font-medium">Enable context menu</label>'))
                .append($('<p class="mt-1 text-xs text-slate-400">Adds a right-click option to send highlighted text directly to your configured Servarr instance search.</p>')))
            .append($('<div class="w-28 flex-shrink-0"></div>')
                .append($('<input type="checkbox" id="toggle-context-menu" class="hidden">').prop('checked', settings.config.contextMenu))
            );
        body.append(row);

        const $accessKey = $('<input type="text" id="context-menu-access-key" maxlength="1" autocomplete="off" spellcheck="false" aria-describedby="context-menu-access-key-help" class="w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-center uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500">')
            .val(settings.config.contextMenuAccessKey || '');

        const keyRow = $('<div class="flex items-start justify-between gap-4"></div>')
            .append($('<div class="flex-1"></div>')
                .append($('<label for="context-menu-access-key" class="font-medium">Menu shortcut key</label>'))
                .append($('<p id="context-menu-access-key-help" class="mt-1 text-xs text-slate-400">Optional. The letter that selects the <em>Search Servarr</em> entry from the keyboard while the right-click menu is open. Set this if the default clashes with another entry in your browser\'s menu (for example its own search entry); leave it blank to keep the browser default.</p>')))
            .append($('<div class="w-28 flex-shrink-0"></div>').append($accessKey));

        body.append(keyRow);
    } else {
        body.append($('<p class="text-xs text-rose-400">Context menus are not supported in this browser.</p>'));
    }

    card.append(header, body);
    $('#contextMenuOptionsForm').empty().append(card);

    if (browser.contextMenus) {
        initToggle('#toggle-context-menu', {}, setSettingsPropertiesFromContextMenuForm);

        $('#context-menu-access-key').on('input change', setSettingsPropertiesFromContextMenuForm);
    }
};

/**
 * Update settings from the context menu form fields
 */
async function setSettingsPropertiesFromContextMenuForm() {
    const settings = await getSettings();

    const $menu = $('#toggle-context-menu');

    // Only update if the element exists (Firefox MV2 vs MV3 differences)
    if ($menu.length) {
        const newVal = $menu.prop('checked');

        settings.config.contextMenu = newVal;
    } else {
        // Fallback to false if toggle not present
        settings.config.contextMenu = false;
    }

    const $accessKey = $('#context-menu-access-key');

    if ($accessKey.length) {
        // a single letter or digit; anything else (including the menu's own '&' marker) clears it
        const key = ($accessKey.val() || '').trim().charAt(0);

        settings.config.contextMenuAccessKey = /^[a-z0-9]$/i.test(key) ? key.toUpperCase() : '';
    }

    await setSettings(settings);
}