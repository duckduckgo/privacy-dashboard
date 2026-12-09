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
    // the header and the note follow the switch (optimistic state), not the model, which only updates after the round trip to native
    const [toggleState, onToggle] = useToggleState(model, toggle);

    return (
        <div {...rest}>
            <div class="card-list--bordered">
                {model.isBroken && <HeaderDisabled model={model} state={state} toggleState={toggleState} toggle={onToggle} />}
                {!model.isBroken && <HeaderDefault model={model} state={state} toggleState={toggleState} toggle={onToggle} />}
                {model.userScriptsMainFrameOnly && <UserScriptsMainFrameOnlyNote protectionsEnabled={toggleState.active} />}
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
 * Warns, under the protections toggle, that the page's user scripts run in the main frame only.
 * Says tracker blocking stays on only while the switch shows protections on.
 * @param {object} props
 * @param {boolean} props.protectionsEnabled
 */
function UserScriptsMainFrameOnlyNote({ protectionsEnabled }) {
    const text = protectionsEnabled
        ? `${ns.site('userScriptsMainFrameOnly.title')} ${ns.site('userScriptsMainFrameOnlyTrackerBlocking.title')}`
        : ns.site('userScriptsMainFrameOnly.title');
    return (
        <div className="note note--nested note--inline-warning">
            <svg className="note__icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    fill="currentColor"
                    d="M8.15719 4.27274C9.82106 1.23884 14.1794 1.23884 15.8433 4.27275L21.4573 14.5093C23.0592 17.4303 20.9457 21 17.6142 21H6.38627C3.05484 21 0.941261 17.4303 2.5432 14.5093L8.15719 4.27274ZM10.7831 7.65621C10.7652 7.29922 11.0498 7 11.4073 7H12.5932C12.9506 7 13.2353 7.29922 13.2174 7.65621L12.9674 12.6562C12.9508 12.9888 12.6763 13.25 12.3432 13.25H11.6573C11.3242 13.25 11.0497 12.9888 11.0331 12.6562L10.7831 7.65621ZM13.2502 15.75C13.2502 16.4404 12.6906 17 12.0002 17C11.3099 17 10.7502 16.4404 10.7502 15.75C10.7502 15.0596 11.3099 14.5 12.0002 14.5C12.6906 14.5 13.2502 15.0596 13.2502 15.75Z"
                />
            </svg>
            <p className="note__text">{text}</p>
        </div>
    );
}

/**
 * @param {object} props
 * @param {UIState} props.state
 * @param {MigrationModel} props.model
 * @param {ToggleState} props.toggleState
 * @param {() => void} props.toggle
 */
function HeaderDefault(props) {
    const text = ns.site('websiteNotWorkingAdvice.title');
    const showHelp = props.state === 'site-not-working' && !props.model.isAllowlisted;
    const { toggleState, toggle } = props;
    return (
        <div className={toggleState.active ? 'protection-toggle protection-toggle--on' : 'protection-toggle'}>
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
 * @param {ToggleState} props.toggleState
 * @param {() => void} props.toggle
 */
function HeaderDisabled(props) {
    let text = i18n.t('site:protectionsDisabledRemote.title');
    if (props.model.isDenylisted) {
        text = i18n.t('site:protectionsDisabledRemoteOverride.title');
    }
    const { toggleState, toggle } = props;
    return (
        <>
            <div className={toggleState.active ? 'padding-x padding-y--reduced protection-toggle--on' : 'padding-x padding-y--reduced'}>
                <ProtectionToggleView toggleState={toggleState} toggle={toggle} />
            </div>
            <div className="note note--nested">{text}</div>
        </>
    );
}
