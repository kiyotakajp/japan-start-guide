/** Live native availability shared by the travel views; cohort ownership is checked separately. */
export function availableTravelControl(element: HTMLElement, includeHiddenClass = true): boolean {
  return element.isConnected && !element.matches(':disabled') && !element.closest('[inert],[hidden],fieldset[disabled]' + (includeHiddenClass ? ',.hidden-content' : ''));
}
