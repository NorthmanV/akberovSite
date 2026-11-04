const languageStorageKey = 'preferred-language';
const supportedLanguages = ['en', 'ru'];
const languageScript = document.querySelector('script[src$="js/language-selector.js"]');
const siteRoot = new URL('../', languageScript.src);
const localizedPage = document.documentElement.dataset.localizedPage;
const localizedPagePaths = {
    home: { en: '', ru: 'ru/' },
    apps: { en: 'apps.html', ru: 'ru/apps.html' },
    about: { en: 'about.html', ru: 'ru/about.html' },
    privacy: { en: 'privacy.html', ru: 'ru/privacy.html' },
    'renovation-costs': {
        en: 'blog/how-to-track-home-renovation-costs/',
        ru: 'ru/blog/how-to-track-home-renovation-costs/',
    },
};
const isLocalizedPage = Object.keys(localizedPagePaths).includes(localizedPage);
const isLocalizedHome = localizedPage === 'home';
const pageLanguage = document.documentElement.lang.split('-')[0];

const getLocalizedPageUrl = (page, language) => {
    let path = localizedPagePaths[page][language];
    // Directory URLs are served by GitHub Pages; explicit files support local previews.
    if (siteRoot.protocol === 'file:' && (!path || path.endsWith('/'))) path += 'index.html';
    return new URL(path, siteRoot);
};

const getPageDestination = (language) => {
    const destination = getLocalizedPageUrl(localizedPage, language);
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

    const browserLanguage = navigator.languages?.[0] || navigator.language || '';
    return browserLanguage.toLowerCase().split('-')[0] === 'ru' ? 'ru' : 'en';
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
if (isLocalizedHome && pageLanguage === 'en' && getPreferredLanguage() === 'ru') {
    window.location.replace(getPageDestination('ru').href);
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
        let accessibleLabel = `Choose language, ${languageName} selected`;
        if (pageLanguage === 'ru') accessibleLabel = `Выбрать язык, выбран ${languageName}`;
        toggle.setAttribute('aria-label', accessibleLabel);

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
