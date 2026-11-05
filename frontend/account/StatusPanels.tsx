import type {StatusPorts} from './status-contract';
export function AccountLoading({ports}:{ports:StatusPorts}) {return ports.text(ports.t('loadingAccount'));}
export function AccountLoadError({ports,retry}:{ports:StatusPorts;retry:(source:HTMLButtonElement)=>void}) {
 return [
  <p key="message" data-i18n="loadFailed">{ports.text(ports.t('loadFailed'))}</p>,
  <button key="retry" className="btn btn-secondary" id="retryAccountBtn" type="button" data-i18n="retryButton" onClick={event=>retry(event.currentTarget)}>{ports.text(ports.t('retryButton'))}</button>
 ];
}
