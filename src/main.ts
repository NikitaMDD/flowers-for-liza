import './style.css';

import { Scene } from './core/Scene';

const app = document.querySelector<HTMLElement>('#app');

if (!app) {
    throw new Error('App container not found');
}

const scene = new Scene(app);

scene.start();

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        scene.destroy();
    });
}