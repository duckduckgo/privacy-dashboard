import html from 'nanohtml';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { render, h, Fragment, createContext } from 'preact';

import { useState } from 'preact/hooks';
import { i18n, ns } from '../base/localize';
import { TextLink } from '../components/text-link.jsx';
import { ProtectionToggleView, useToggleState } from '../components/toggle';

/**
 * @typedef MigrationModel
 * @property {boolean} isAllowlisted
 * @property {boolean} isBroken
 * @property {boolean} isDenylisted
 * @property {boolean} [userScriptsMainFrameOnly]
 * @property {boolean} protectionsEnabled
 * @property {import("../platform-features.mjs").PlatformFeatures} features
 */

/**
 * A wrapper around the preact render
 * @param {import('../models/site.js').PublicSiteModel} model
 * @returns {HTMLElement}
 */
export function protectionHeader(model) {
    const root = html`<div data-testid="protectionHeader"></div>`;
    const migrationModel = {
        protectionsEnabled: model.protectionsEnabled,
        isAllowlisted: model.isAllowlisted,
        isDenylisted: model.isDenylisted,
        features: model.features,
        isBroken: model.isBroken,
    };
    const toggle = () => {
        return /** @type {any} */ (model).toggleAllowlist({ screen: 'primaryScreen' });
    };
    render(
        <ProtectionHeader model={migrationModel} toggle={toggle}>
            <ProtectionHeaderText />
        </ProtectionHeader>,
        root
    );
    return root;
}

/**
 * @typedef {'form-trigger' | 'site-not-working' | 'help-trigger' } UIState
 * @typedef {{text: string; label: string; active: boolean; disabled: boolean; toggled: boolean}} ToggleState
 */

export const ProtectionContext = createContext(
    /** @type {{state: UIState, setState: (st: UIState) => void; model: MigrationModel}} */ ({})
);

/**
 * @param {object} props
 * @param {MigrationModel} props.model
 * @param {UIState} [props.initialState]
 * @param {() => void} props.toggle
 * @param {import("preact").ComponentChildren} [props.children] - children can use useContext(ProtectionContext) to access state
 */
export function ProtectionHeader({ model, initialState, toggle, children, ...rest }) {
    /** @type {UIState} */
    let initial;
    if (initialState) {
        initial = initialState;
    } else {
        if (model.isBroken || model.isAllowlisted) {
            initial = 'form-trigger';
        } else {
            initial = 'help-trigger';
        }
    }
    const [state, setState] = useState(/** @type {UIState} */ (initial));

    return (
        <div {...rest}>
            <div class="card-list--bordered">
                {model.isBroken && <HeaderDisabled model={model} state={state} toggle={toggle} />}
                {!model.isBroken && <HeaderDefault model={model} state={state} toggle={toggle} />}
                {model.userScriptsMainFrameOnly && <div className="note note--nested">{ns.site('userScriptsMainFrameOnly.title')}</div>}
            </div>
            <ProtectionContext.Provider
                value={{
                    state,
                    setState,
                    model,
                }}
            >
                {children}
            </ProtectionContext.Provider>
        </div>
    );
}

export function ProtectionHeaderText() {
    // prettier-ignore
    const buttonText = ns.site('websiteNotWorkingPrompt.title')

    function onClickTextLink(e) {
        e.preventDefault();
        // dispatching this for now, since there a few things that
        // are checked/used in the existing view
        window.dispatchEvent(new CustomEvent('open-feedback'));
    }

    return (
        <div className="text--center">
            <TextLink onClick={onClickTextLink} rounded={true}>
                {buttonText}
            </TextLink>
        </div>
    );
}

/**
 * Yellow, like the note below it, when the page's user scripts run in the main frame only; green when protections are on.
 * @param {boolean} active
 * @param {boolean} [userScriptsMainFrameOnly]
 */
function toggleClassName(active, userScriptsMainFrameOnly) {
    if (userScriptsMainFrameOnly) return 'protection-toggle protection-toggle--notice';
    return active ? 'protection-toggle protection-toggle--on' : 'protection-toggle';
}

/**
 * @param {object} props
 * @param {UIState} props.state
 * @param {MigrationModel} props.model
 * @param {() => void} props.toggle
 */
function HeaderDefault(props) {
    const text = ns.site('websiteNotWorkingAdvice.title');
    const showHelp = props.state === 'site-not-working' && !props.model.isAllowlisted;
    // the green row follows the switch (optimistic state), not the model, which only updates after the round trip to native
    const [toggleState, toggle] = useToggleState(props.model, props.toggle);
    return (
        <div className={toggleClassName(toggleState.active, props.model.userScriptsMainFrameOnly)}>
            <div className="protection-toggle__row">
                <ProtectionToggleView toggleState={toggleState} toggle={toggle} />
            </div>
            {showHelp && <div className="protection-toggle__row protection-toggle__row--alt">{text}</div>}
        </div>
    );
}

/**
 * @param {object} props
 * @param {UIState} props.state
 * @param {MigrationModel} props.model
 * @param {() => void} props.toggle
 */
function HeaderDisabled(props) {
    let text = i18n.t('site:protectionsDisabledRemote.title');
    if (props.model.isDenylisted) {
        text = i18n.t('site:protectionsDisabledRemoteOverride.title');
    }
    const [toggleState, toggle] = useToggleState(props.model, props.toggle);
    return (
        <>
            <div className={toggleState.active ? 'padding-x padding-y--reduced protection-toggle--on' : 'padding-x padding-y--reduced'}>
                <ProtectionToggleView toggleState={toggleState} toggle={toggle} />
            </div>
            <div className="note note--nested">{text}</div>
        </>
    );
}
