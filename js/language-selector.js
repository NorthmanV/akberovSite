const languageStorageKey = 'preferred-language';
const supportedLanguages = ['en', 'ru', 'de', 'es', 'fr', 'it'];
const languageScript = document.querySelector('script[src$="js/language-selector.js"]');
const siteRoot = new URL('../', languageScript.src);
const localizedPage = document.documentElement.dataset.localizedPage;
const localizedPagePaths = {
    home: '',
    apps: 'apps',
    brainmory: 'brainmory',
    about: 'about',
    privacy: 'privacy',
    'renovation-costs': 'blog/how-to-track-home-renovation-costs',
    'couples-year-in-review': 'blog/year-in-review-for-couples',
    'replace-infinite-scrolling': 'blog/replace-infinite-scrolling',
    'home-server-room-checklist': 'blog/home-server-room-checklist',
    'hidden-renovation-costs': 'blog/hidden-renovation-costs',
    'private-relationship-archive': 'blog/private-relationship-archive',
    'how-working-memory-works': 'blog/how-working-memory-works',
};
const languageSelectionLabels = {
    en: (name) => `Choose language, ${name} selected`,
    ru: (name) => `Выбрать язык, выбран ${name}`,
    de: (name) => `Sprache auswählen, ${name} ausgewählt`,
    es: (name) => `Elegir idioma, ${name} seleccionado`,
    fr: (name) => `Choisir la langue, ${name} sélectionné`,
    it: (name) => `Scegli la lingua, ${name} selezionato`,
};
const resolveSiteUrl = (rawPath) => {
    let path = rawPath.replace(/^\/+/, '');
    // Directory and extensionless URLs are served by GitHub Pages; explicit files support local previews.
    if (siteRoot.protocol === 'file:') {
        if (!path || path.endsWith('/')) path += 'index.html';
        else if (!path.endsWith('.html')) path += '.html';
    }
    return new URL(path, siteRoot);
};

const getAlternatePagePaths = () => {
    const paths = {};
    document.querySelectorAll('link[rel="alternate"][hreflang][href]').forEach((link) => {
        const language = link.getAttribute('hreflang').toLowerCase().split('-')[0];
        if (!supportedLanguages.includes(language)) return;

        try {
            const alternateUrl = new URL(link.getAttribute('href'), window.location.href);
            paths[language] = alternateUrl.pathname.replace(/^\/+/, '');
        } catch {
            // Ignore malformed alternate links.
        }
    });
    return paths;
};

const alternatePagePaths = getAlternatePagePaths();
const hasKnownLocalizedPage = Object.keys(localizedPagePaths).includes(localizedPage);
const hasAlternateLanguages = Object.keys(alternatePagePaths).length > 1;
const isLocalizedPage = hasKnownLocalizedPage || hasAlternateLanguages;
const isLocalizedHome = localizedPage === 'home';
const pageLanguage = document.documentElement.lang.split('-')[0];

const getLocalizedPageUrl = (page, language) => {
    const languagePrefix = language === 'en' ? '' : `${language}/`;
    return resolveSiteUrl(`${languagePrefix}${localizedPagePaths[page]}`);
};

const getPageDestination = (language) => {
    let destination = null;
    if (Object.prototype.hasOwnProperty.call(alternatePagePaths, language)) {
        destination = resolveSiteUrl(alternatePagePaths[language]);
    } else if (hasKnownLocalizedPage) {
        destination = getLocalizedPageUrl(localizedPage, language);
    }
    if (!destination) return null;

    destination.search = window.location.search;
    destination.hash = window.location.hash;
    return destination;
};

const updateLocalizedLinks = (language) => {
    Object.keys(localizedPagePaths).forEach((page) => {
        document.querySelectorAll(`[data-${page}-link]`).forEach((link) => {
            link.href = getLocalizedPageUrl(page, language).href;
        });
    });
};

const getPreferredLanguage = () => {
    try {
        const savedLanguage = window.localStorage.getItem(languageStorageKey);
        if (supportedLanguages.includes(savedLanguage)) return savedLanguage;
    } catch {
        // Browser settings may block access to storage; use the browser language.
    }

    // Preserve an explicit choice even when browser storage is unavailable.
    const urlLanguage = new URL(window.location.href).searchParams.get('lang');
    if (supportedLanguages.includes(urlLanguage)) return urlLanguage;

    const browserLocale = navigator.languages?.[0] || navigator.language || '';
    const browserLanguage = browserLocale.toLowerCase().split('-')[0];
    return supportedLanguages.includes(browserLanguage) ? browserLanguage : 'en';
};

const savePreferredLanguage = (language) => {
    try {
        window.localStorage.setItem(languageStorageKey, language);
        return true;
    } catch {
        return false;
    }
};

// Only the English home is an automatic entry point. Localized URLs stay explicit.
if (isLocalizedHome && pageLanguage === 'en') {
    const preferredLanguage = getPreferredLanguage();
    const destination = preferredLanguage === 'en' ? null : getPageDestination(preferredLanguage);
    if (destination) window.location.replace(destination.href);
}

document.querySelectorAll('[data-language-selector]').forEach((selector) => {
    const toggle = selector.querySelector('[data-language-toggle]');
    const optionsPanel = selector.querySelector('[data-language-options]');
    const label = selector.querySelector('[data-language-label]');
    const options = [...selector.querySelectorAll('[data-language-option]')];

    const setOpen = (isOpen) => {
        optionsPanel.hidden = !isOpen;
        toggle.setAttribute('aria-expanded', String(isOpen));
    };

    const handleToggle = () => setOpen(optionsPanel.hidden);

    const updateSelectedLanguage = (language) => {
        const selectedOption = options.find((option) => option.lang === language);
        if (!selectedOption) return;

        label.textContent = selectedOption.dataset.languageOption;
        const languageName = selectedOption.firstElementChild.textContent;
        const formatAccessibleLabel = languageSelectionLabels[pageLanguage] ?? languageSelectionLabels.en;
        toggle.setAttribute('aria-label', formatAccessibleLabel(languageName));

        options.forEach((option) => {
            const isSelected = option === selectedOption;
            option.setAttribute('aria-pressed', String(isSelected));
            option.querySelector('[data-language-check]').hidden = !isSelected;
        });
    };

    const handleSelection = (event) => {
        const language = event.currentTarget.lang;
        if (!supportedLanguages.includes(language)) return;

        updateSelectedLanguage(language);
        const isPreferenceSaved = savePreferredLanguage(language);
        updateLocalizedLinks(language);
        setOpen(false);
        toggle.focus();

        if (!isLocalizedPage || language === pageLanguage) return;

        const destination = getPageDestination(language);
        if (!destination) return;
        destination.searchParams.delete('lang');
        if (!isPreferenceSaved) destination.searchParams.set('lang', language);
        window.location.assign(destination.href);
    };

    const handleOutsideClick = (event) => {
        if (selector.contains(event.target)) return;
        setOpen(false);
    };

    const handleKeyDown = (event) => {
        if (event.key !== 'Escape' || optionsPanel.hidden) return;
        event.preventDefault();
        setOpen(false);
        toggle.focus();
    };

    const handleFocusOut = (event) => {
        if (selector.contains(event.relatedTarget)) return;
        setOpen(false);
    };

    let selectedLanguage = getPreferredLanguage();
    // An explicit localized URL takes precedence over a saved/browser preference.
    if (isLocalizedPage) selectedLanguage = pageLanguage;
    updateSelectedLanguage(selectedLanguage);
    updateLocalizedLinks(selectedLanguage);

    toggle.addEventListener('click', handleToggle);
    options.forEach((option) => option.addEventListener('click', handleSelection));
    document.addEventListener('click', handleOutsideClick);
    selector.addEventListener('keydown', handleKeyDown);
    selector.addEventListener('focusout', handleFocusOut);
});
