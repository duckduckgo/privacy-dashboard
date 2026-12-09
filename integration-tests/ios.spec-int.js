import { test, expect } from '@playwright/test';
import { testDataStates } from './utils/states-with-fixtures';
import { MockData } from '../shared/js/ui/views/tests/generate-data.mjs';
import { DashboardPage } from './DashboardPage';
import { toggleFlows } from './utils/common-flows';
import { heroBlockedFlows } from './utils/hero-flows';

test.describe('page data (no trackers)', () => {
    test('should fetch initial data', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates.protectionsOn]);
        await dash.showsPrimaryScreen();
    });
    test('should accept updates when on trackers list screen', { tag: '@screenshots' }, async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([testDataStates.protectionsOn]);
        await dash.viewTrackerCompanies();
        await dash.screenshot('tracker-list-before.png');
        await dash.addState([testDataStates.cnn]);
        await dash.waitForCompanyName('Google LLC');
        await dash.screenshot('tracker-list-after.png');
    });
    test('should accept updates when on non-trackers list screen', { tag: '@screenshots' }, async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([testDataStates.protectionsOn]);
        await dash.viewThirdParties();
        await dash.screenshot('non-tracker-list-before.png');
        await dash.addState([testDataStates.cnn]);
        await dash.waitForCompanyName('Google LLC');
        await dash.screenshot('non-tracker-list-after.png');
    });
    test('does not alter the appearance of connection panel', { tag: '@screenshots' }, async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([testDataStates.protectionsOn]);
        await dash.viewConnection();
        await dash.screenshot('connection-before.png');
        await dash.addState([testDataStates.cnn]);
        await dash.screenshot('connection-before.png');
    });
});

test.describe('page data (with trackers)', () => {
    test('should display correct primary screen', { tag: '@screenshots' }, async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([testDataStates.cnn]);
        await dash.showsPrimaryScreen();
        await dash.screenshot('primary-screen.png');
    });
});

test.describe('Protections toggle', () => {
    toggleFlows((page) => DashboardPage.webkit(page));
});

test.describe('main-frame-only note', () => {
    test('drops the tracker blocking line as soon as the switch is turned off', async ({ page }) => {
        const state = new MockData({ url: 'https://example.com' });
        /** @type {any} */ (state.protections).userScriptsMainFrameOnly = true;
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([state]);
        const note = page.getByTestId('protectionHeader').locator('.note--inline-warning');
        await expect(note).toContainText('Tracker blocking remains on.');
        // no new data arrives from native here, so the note must follow the switch, not the model
        await dash.toggleProtectionsOff();
        await expect(note).toBeVisible();
        await expect(note).not.toContainText('Tracker blocking remains on.');
    });
});

test.describe('open external links', () => {
    test('should call ios interface for links', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.reducedMotion();
        await dash.addState([testDataStates.protectionsOn]);
        await dash.viewTrackerCompanies();
        await dash.clickAboutLink();
        await dash.mocks.calledForAboutLink();
    });
});

test.describe('localization', () => {
    test('should load with `pl` locale', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates['locale-pl']]);
        await dash.hasPolishLinkTextForConnectionInfo();
    });
    test('should load with `fr` locale', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates['locale-fr']]);
        await dash.hasFrenchLinkTextForConnectionInfo();
    });
});

test.describe('theme', () => {
    test('onChangeTheme with "light" applies light theme', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates['theme-light']]);
        await dash.hasThemeClass('light');
        await dash.doesNotHaveThemeClass('dark');
    });
    test('onChangeTheme with "dark" applies dark theme', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates['theme-dark']]);
        await dash.hasThemeClass('dark');
        await dash.doesNotHaveThemeClass('light');
    });
});

test.describe('Close', () => {
    test('pressing close should call native API on iOS', async ({ page }) => {
        const dash = await DashboardPage.webkit(page);
        await dash.addState([testDataStates.protectionsOn]);
        await dash.clickClose();
        await dash.mocks.calledForClose();
    });
});

test.describe('cookie prompt management', () => {
    test.describe('none-configurable', () => {
        test('primary screen', async ({ page }) => {
            const dash = await DashboardPage.webkit(page);
            await dash.reducedMotion();
            await dash.addState([testDataStates['consent-managed']]);
            await dash.indicatesCookiesWereManaged();
        });
    });
    test.describe('configurable', () => {
        test.describe('non-cosmetic', () => {
            test('primary screen', async ({ page }) => {
                const dash = await DashboardPage.webkit(page);
                await dash.reducedMotion();
                await dash.addState([testDataStates['consent-managed-configurable']]);
                await dash.indicatesCookiesWereManaged();
            });
            test('secondary screen', async ({ page }) => {
                const dash = await DashboardPage.webkit(page);
                await dash.reducedMotion();
                await dash.addState([testDataStates['consent-managed-configurable']]);
                await dash.viewCookiePromptManagement();
                await dash.disableCookiesInSettings();
                await dash.mocks.calledForOpenSettings();
                await dash.clickCloseFromSecondaryScreen();
                await dash.mocks.calledForClose({ screen: 'consentManaged' });
            });
        });

        test.describe('cosmetic', () => {
            test('primary screen', async ({ page }) => {
                const dash = await DashboardPage.webkit(page);
                await dash.reducedMotion();
                await dash.addState([testDataStates['consent-managed-configurable-cosmetic']]);
                await dash.indicatesCookiesWereHidden();
            });
            test('secondary screen', async ({ page }) => {
                const dash = await DashboardPage.webkit(page);
                await dash.reducedMotion();
                await dash.addState([testDataStates['consent-managed-configurable-cosmetic']]);
                await dash.viewCookiePromptManagement();
                await dash.disableCookiesInSettings();
                await dash.mocks.calledForOpenSettings();
                await dash.clickCloseFromSecondaryScreen();
                await dash.mocks.calledForClose({ screen: 'cookieHidden' });
            });
        });
    });
});

test.describe('breakage form', () => {
    test('sends message when breakage form is triggered from primary screen', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios', opener: 'dashboard' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.clicksWebsiteNotWorking();
        await dash.mocks.calledForReportBreakageFormShown();
    });

    test('sends message when breakage form is triggered from app menu', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.mocks.calledForReportBreakageFormShown();
    });

    test('shows breakage form on category selection screen only', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.showsCategoryTypeSelection();
        await dash.showsBreakageFormTitle();
        await dash.showsOnlyCancelButton();
    });

    test('shows native feedback screen', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.showsCategoryTypeSelection();
        await dash.showsNativeFeedback();
        await dash.showsOnlyCancelButton();
    });

    test('navigates through categories to breakage form', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, {
            screen: 'breakageForm',
            randomisedCategories: 'false',
            platform: 'ios',
        });
        await dash.addState([testDataStates.google]);
        await dash.screenshot('category-type-selection.png');
        await dash.selectsCategoryType('The site is not working as expected', 'notWorking');
        await dash.screenshot('category-selection.png');
        await dash.selectsCategory('Site layout broken', 'layout');
        await dash.breakageFormIsVisible();
        await dash.descriptionPromptIsVisible();
        await dash.screenshot('screen-breakage-form.png');
        await dash.submitFeedbackForm();
        await dash.mocks.calledForSubmitBreakageForm({ category: 'layout', description: '' });
    });

    test('other category is at the end of list', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, {
            screen: 'breakageForm',
            randomisedCategories: 'true',
            platform: 'ios',
        });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.selectsCategoryType('The site is not working as expected', 'notWorking');
        await dash.categoryIsLast('Something else');
    });

    test('hides description prompt on "dislike" category', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, {
            screen: 'breakageForm',
            randomisedCategories: 'false',
            platform: 'ios',
        });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.selectsCategoryType('I dislike the content on this site', 'dislike');
        await dash.breakageFormIsVisible('I dislike the content');
        await dash.descriptionPromptIsNotVisible();
        await dash.screenshot('category-type-dislike.png');
    });

    test('skips to breakage form when disliked', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.showsCategoryTypeSelection();
        await dash.skipsToBreakageFormWhenDisliked();
    });

    test('shows empty description warning', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.selectsCategoryType('The site is not working as expected', 'notWorking');
        await dash.selectsCategory('Something else', 'other');
        await dash.breakageFormIsVisible();
        await dash.submitEmptyFeedbackForm();
        await dash.emptyDescriptionWarningIsVisible();
        await dash.screenshot('screen-breakage-form-empty-description.png');
    });

    test('submits form with description', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'breakageForm', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.selectsCategoryType('The site is not working as expected', 'notWorking');
        await dash.selectsCategory('Something else', 'other');
        await dash.breakageFormIsVisible();
        await dash.submitOtherFeedbackFormWithDescription('something happened');
    });
});

test.describe('opens directly to feedback form', () => {
    test('shows category from previous interaction', async ({ page }) => {
        const dash = await DashboardPage.webkit(page, { screen: 'breakageFormFinalStep', category: 'videos', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.submitsVideoFeedbackFormWhenOpenedDirectly();
    });
    test('requires description when category is "Other"', async ({ page }) => {
        const dash = await DashboardPage.webkit(page, { screen: 'breakageFormFinalStep', category: 'other', platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.submitsOtherFeedbackFormWhenOpenedDirectly();
    });
});

test.describe('opens toggle report', () => {
    test('sends toggle report', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'toggleReport', platform: 'ios', opener: 'menu' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.toggleReportIsVisible();
        await dash.screenshot('screen-toggle-report.png');
        await dash.showsOnlyDoneButton('toggleReport');
        await dash.sendToggleReport();
    });
    test('rejects toggle report', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'toggleReport', platform: 'ios', opener: 'dashboard' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.toggleReportIsVisible();
        await dash.rejectToggleReport();
    });
    test('shows information once', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { screen: 'toggleReport', platform: 'ios', opener: 'dashboard' });
        await dash.addState([testDataStates.google]);
        await dash.toggleReportIsVisible();
        await dash.showsInformation();
        await dash.cannotHideInformation();
        await dash.screenshot('screen-toggle-report-show.png');
    });
});

test.describe('stack based router', () => {
    test('goes back and forward in categorySelection flow', async ({ page }) => {
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        // await dash.reducedMotion(); // TODO: Removed because back button was going back two steps rather than one
        await dash.addState([testDataStates.google]);

        await dash.clicksWebsiteNotWorking();
        await dash.showsCategoryTypeSelection();
        await dash.selectsCategoryType('The site is not working as expected', 'notWorking');
        await dash.showsCategorySelection();
        await dash.selectsCategory('Site layout broken', 'layout');
        await dash.breakageFormIsVisible();
        await dash.nav.goesBackToPrimaryScreenFromBreakageScreen();
    });
    test('goes back and forward generally', async ({ page }) => {
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.google]);
        await dash.clicksWebsiteNotWorking();
        await dash.showsCategoryTypeSelection();

        // needed to allow the router to settle
        // playwright is too fast here and is doing something a user never could
        await page.goBack();
        await dash.showsPrimaryScreen();

        // same as previous wait point
        await page.goForward();
        await dash.showsCategoryTypeSelection();
    });
});

test.describe('phishing & malware protection', () => {
    test('phishing warning', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.phishing]);
        await dash.screenshot('phishing-warning.png');
        await dash.hasPhishingIcon();
        await dash.hasPhishingHeadingText();
        await dash.hasPhishingWarningText();
        await dash.hasPhishingStatusText();
        await dash.connectionLinkDoesntShow();
    });

    test('malware warning', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.malware]);
        await dash.page.pause();
        await dash.screenshot('malware-warning.png');
        await dash.hasMalwareIcon();
        await dash.hasMalwareHeadingText();
        await dash.hasMalwareWarningText();
        await dash.hasMalwareStatusText();
        await dash.connectionLinkDoesntShow();
    });

    test('scam warning', { tag: '@screenshots' }, async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.scam]);
        await dash.page.pause();
        await dash.screenshot('scam-warning.png');
        await dash.hasScamIcon();
        await dash.hasScamHeadingText();
        await dash.hasScamWarningText();
        await dash.hasScamStatusText();
        await dash.connectionLinkDoesntShow();
    });

    test('shows report as safe link', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.malware]);
        await dash.clickReportAsSafeLink();
        await dash.mocks.calledForReportAsSafeLink('https://privacy-test-pages.site/security/badware/malware.html');
    });

    test('shows malware help page link', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.malware]);
        await dash.clickMalwareHelpPageLink();
        await dash.mocks.calledForHelpPagesLink();
    });

    test('shows phishing help page link', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.phishing]);
        await dash.clickPhishingHelpPageLink();
        await dash.mocks.calledForHelpPagesLink();
    });

    test('shows scam help page link', async ({ page }) => {
        /** @type {DashboardPage} */
        const dash = await DashboardPage.webkit(page, { platform: 'ios' });
        await dash.reducedMotion();
        await dash.addState([testDataStates.scam]);
        await dash.clickScamHelpPageLink();
        await dash.mocks.calledForHelpPagesLink();
    });
});

heroBlockedFlows(async (page, state) => {
    const dash = await DashboardPage.webkit(page);
    await dash.addState([state]);
    return dash;
});

test.describe('screenshots', { tag: '@screenshots' }, () => {
    const states = [
        { name: '01', state: testDataStates.protectionsOn },
        { name: '02', state: testDataStates.protectionsOn_blocked },
        { name: '03', state: testDataStates.protectionsOn_blocked_allowedTrackers },
        { name: '04', state: testDataStates.protectionsOn_blocked_allowedNonTrackers },
        { name: '05', state: testDataStates.protectionsOn_blocked_allowedTrackers_allowedNonTrackers },
        { name: '06', state: testDataStates.protectionsOn_allowedTrackers },
        { name: '07', state: testDataStates.protectionsOn_allowedNonTrackers },
        { name: '08', state: testDataStates.protectionsOn_allowedTrackers_allowedNonTrackers },
        { name: '09', state: testDataStates.protectionsOff_allowedTrackers },
        { name: '10', state: testDataStates.protectionsOff_allowedNonTrackers },
        { name: '11', state: testDataStates.protectionsOff_allowedTrackers_allowedNonTrackers },
        { name: '12', state: testDataStates.protectionsOn_allowedFirstParty },
        { name: '13', state: testDataStates.protectionsOn_allowedFirstParty_allowedNonTrackers },
        { name: 'ad-attribution', state: testDataStates['ad-attribution'] },
        { name: 'new-entities', state: testDataStates['new-entities'] },
        { name: 'upgraded+secure', state: testDataStates['upgraded+secure'] },
        { name: 'google-off', state: testDataStates['google-off'] },
        { name: 'cnn', state: testDataStates.cnn },
        { name: 'allowlisted', state: testDataStates.allowlisted },
    ];
    for (const { name, state } of states) {
        test(name, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            const dash = await DashboardPage.webkit(page);
            await dash.reducedMotion();
            await dash.screenshotEachScreenForState(name, state);
        });
    }
});
