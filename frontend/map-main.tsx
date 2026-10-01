import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { MapApp } from './map/MapApp';
import 'leaflet/dist/leaflet.css';
import './react.css';

const root = document.getElementById('react-root');
if (root?.dataset.page === 'map') hydrateRoot(root, <StrictMode><MapApp /></StrictMode>);
