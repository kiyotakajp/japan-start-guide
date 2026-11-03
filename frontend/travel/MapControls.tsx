/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type { createElement } from 'react';
import type { createPortal } from 'react-dom';
import type { MapPanelsPresentation } from './map-panels';

export function renderMapControls(React:{createElement:typeof createElement},portal:typeof createPortal,state:MapPanelsPresentation):React.ReactPortal[] {
  const {view:v,targets,act}=state,c=v.copy,route=v.routes.find(route=>route.id===v.activeRouteId);
  return [portal([
    <button key="add" id="addMarkerBtn" className="btn btn-primary" type="button" disabled={v.adding} onClick={e=>act('add','',e.currentTarget)}>{c.addMarker}</button>,
    <button key="cancel" id="cancelAddMarkerBtn" className={`btn btn-secondary hidden-button${v.adding?' show':''}`} type="button"
      onClick={e=>act('cancel','',e.currentTarget)}>{c.cancelMarker}</button>
  ],targets.toolbar,'map-toolbar'),portal([
    <div key="summary"><span>{c.popupActive}</span><strong id="activeRouteMapTitle">{route?.title??''}</strong><p id="activeRouteMapText">{route?c.activeRouteText:''}</p></div>,
    <button key="clear" id="clearRouteMapBtn" className="btn btn-secondary" type="button" onClick={e=>act('clear','',e.currentTarget)}>{c.clearRoute}</button>
  ],targets.banner,'map-banner')];
}
