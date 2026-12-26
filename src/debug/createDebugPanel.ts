import type { BouquetConfig } from '../config/bouquet';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { ShaderMaterial } from 'three';
import type { PetalConfig } from '../config/petal';

import { lightingConfig } from '../config/lighting';
import { particlePhysicsConfig, pointerConfig } from '../config/particles';

import type {
    FlowerConfig, FlowerView, Species,
} from '../flowers/types';

export function createDebugPanel(
    getMaterials: () => ShaderMaterial[],
    bloom: UnrealBloomPass,
    controls: OrbitControls,
    presets: Record<Species, FlowerConfig>,
    bouquet: BouquetConfig,
    initialView: FlowerView,
    selectView: (view: FlowerView) => void,
    updatePaper: () => void,
    rebuildFlower: () => void,
    rebuildCenter: () => void,
    setBloomProgress: (progress: number) => void,
) {
    const gui = new GUI({ title: 'Flowers · Настройки', width: 310 });
    const style = gui.domElement.style;
    style.maxWidth = 'calc(100vw - 24px)';
    style.setProperty('--name-width', '52%');
    style.setProperty('--number-color', '#f29bb2');
    style.setProperty('--widget-color', '#39333d');
    style.setProperty('--background-color', '#19151e');

    // These two objects are read by the simulation on every frame.
    const physics = gui.addFolder('Физика букв').close();
    physics.add(particlePhysicsConfig, 'interactionRadius', 0.05, 1, 0.01).name('Радиус');
    physics.add(particlePhysicsConfig, 'repulsionStrength', 0, 150, 1).name('Отталкивание');
    physics.add(particlePhysicsConfig, 'dragStrength', 0, 80, 1).name('Увлечение');
    physics.add(particlePhysicsConfig, 'stiffness', 5, 250, 1).name('Жёсткость');
    physics.add(particlePhysicsConfig, 'damping', 1, 40, 0.5).name('Затухание');

    const pointer = gui.addFolder('Курсор и касания').close();
    pointer.add(pointerConfig, 'maxSpeed', 100, 3000, 50).name('Скорость, px/s');
    pointer.add(pointerConfig, 'acceleration', 1, 60, 1).name('Нарастание');
    pointer.add(pointerConfig, 'decay', 1, 40, 1).name('Спад');
    pointer.add(pointerConfig, 'holdIntensity', 0, 3, 0.05).name('Сила удержания');
    pointer.add(pointerConfig, 'holdDelay', 0, 1000, 10).name('Удержание, мс');
    pointer.add(pointerConfig, 'dragThreshold', 1, 25, 1).name('Порог сдвига, px');

    const light = structuredClone(lightingConfig);
    const lighting = gui.addFolder('Освещение').close();
    lighting.add(light, 'ambient', 0, 2, 0.01).name('Фоновый свет');
    lighting.add(light, 'diffuse', 0, 3, 0.01).name('Рассеянный свет');
    lighting.add(light, 'specular', 0, 2, 0.01).name('Блик');
    lighting.add(light, 'shininess', 1, 128, 1).name('Резкость блика');
    lighting.add(light, 'rimStrength', 0, 3, 0.01).name('Подсветка краёв');
    lighting.add(light, 'rimPower', 0.1, 10, 0.1).name('Спад по краям');
    lighting.addColor(light, 'lightColor').name('Цвет света');
    lighting.addColor(light, 'rimColor').name('Цвет контура');

    const direction = lighting.addFolder('Направление').close();
    for (const axis of ['x', 'y', 'z'] as const) {
        direction.add(light.lightDirection, axis, -1, 1, 0.01).name(axis.toUpperCase());
    }

    const applyLighting = () => {
        for (const material of getMaterials()) {
            const u = material.uniforms;

            u.uAmbient!.value = light.ambient;
            u.uDiffuse!.value = light.diffuse;
            u.uSpecular!.value = light.specular;
            u.uShininess!.value = light.shininess;

            u.uRimStrength!.value = light.rimStrength;
            u.uRimPower!.value = light.rimPower;

            u.uLightColor!.value.set(light.lightColor);
            u.uRimColor!.value.set(light.rimColor);

            const { x, y, z } = light.lightDirection;

            const vector =
                u.uLightDirection!.value.set(x, y, z);

            if (vector.lengthSq() === 0) {
                vector.set(0, 0, 1);
            }

            vector.normalize();
        }
    };

    lighting.onChange(applyLighting);

    let rebuildFrame = 0;
    let fullRebuild = false;
    const queueRebuild = (wholeFlower: boolean) => {
        fullRebuild ||= wholeFlower;
        if (rebuildFrame) return;

        rebuildFrame = requestAnimationFrame(() => {
            rebuildFrame = 0;
            if (fullRebuild) {
                rebuildFlower();
                applyLighting();
            } else {
                rebuildCenter();
            }
            fullRebuild = false;
        });
    };
    const current = { view: initialView };
    const labels = { 'Лилия': 'lily', 'Альстромерия': 'alstroemeria' } as const;
    const selector = gui.add(current, 'view', { 'Букет': 'bouquet', ...labels }).name('Композиция');
    const arrangement = gui.addFolder('Букет').show(current.view === 'bouquet');
    arrangement.add(bouquet, 'bloomProgress', 0, 1, 0.001).name('Раскрытие')
        .onChange((value: number) => {
            if (current.view === 'bouquet') setBloomProgress(value);
        });
    arrangement.add(bouquet, 'spread', 0.85, 1.15, 0.01).name('Ширина букета')
        .onFinishChange(() => queueRebuild(true));
    arrangement.add(bouquet, 'lilyScale', 0.8, 1.2, 0.01).name('Размер лилий')
        .onFinishChange(() => queueRebuild(true));
    arrangement.add(bouquet, 'seed', 1, 9999, 1).name('Seed букета')
        .onFinishChange(() => queueRebuild(true));
    const paper = arrangement.addFolder('Упаковка');
    paper.add(bouquet.paper, 'enabled').name('Показать бумагу').onChange(updatePaper);
    paper.add(bouquet.paper, 'ribbon').name('Лента и бант').onChange(updatePaper);
    paper.addColor(bouquet.paper, 'ribbonColor').name('Цвет ленты').onChange(updatePaper);
    paper.add(bouquet.paper, 'opacity', 0, 0.75, 0.01).name('Непрозрачность').onChange(updatePaper);
    paper.add(bouquet.paper, 'folds', 0, 1.5, 0.05).name('Глубина складок').onFinishChange(updatePaper);

    const panels = Object.entries(labels).map(([label, species]) => {
        const panel = gui.addFolder(label);
        addFlowerControls(
            panel, presets[species],
            () => queueRebuild(true),
            () => queueRebuild(false),
            progress => {
                if (species === current.view) setBloomProgress(progress);
            },
        );
        panel.show(species === current.view);
        return { panel, species };
    });
    selector.onChange((value: FlowerView) => {
        selectView(value);
        arrangement.show(value === 'bouquet');
        for (const { panel, species } of panels) panel.show(species === value);
        queueRebuild(true);
    });

    const glow = gui.addFolder('Bloom');
    glow.add(bloom, 'enabled').name('Включить');
    glow.add(bloom, 'strength', 0, 3, 0.01).name('Интенсивность');
    glow.add(bloom, 'radius', 0, 1, 0.01).name('Радиус');
    glow.add(bloom, 'threshold', 0, 2, 0.01).name('Порог яркости');

    const camera = gui.addFolder('Камера').close();
    camera.add(controls, 'autoRotate').name('Автовращение');
    camera.add(controls, 'autoRotateSpeed', -4, 4, 0.1).name('Скорость');
    camera.add(controls, 'reset').name('Исходный ракурс');

    const actions = {
        reset: () => { gui.reset(); queueRebuild(true); },
        download: () => {
            const { enabled, strength, radius, threshold } = bloom;
            const { autoRotate, autoRotateSpeed } = controls;
            const settings = {
                particlePhysicsConfig,
                pointerConfig,
                ...(current.view === 'bouquet'
                    ? { bouquetConfig: bouquet, presets }
                    : { [current.view + 'Config']: presets[current.view] }),
                lightingConfig: light,
                bloomConfig: { enabled, strength, radius, threshold },
                camera: { autoRotate, autoRotateSpeed },
            };
            const file = new Blob([JSON.stringify(settings, null, 2)], {
                type: 'application/json',
            });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(file);
            link.download = 'flowers-for-liza.json';
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        },
    };
    gui.add(actions, 'download').name('Скачать настройки JSON');
    gui.add(actions, 'reset').name('Сбросить параметры');

    if (window.matchMedia('(max-width: 640px)').matches) gui.close();

    return () => {
        gui.reset();
        cancelAnimationFrame(rebuildFrame);
        gui.destroy();
    };
}


function addPetalControls(
    petal: GUI,
    petalSettings: PetalConfig,
    scheduleRebuild: () => void,
) {
    const shape = petal.addFolder('Геометрия');

    shape.add(
        petalSettings,
        'length',
        1,
        6,
        0.05,
    ).name('Длина');

    shape.add(
        petalSettings,
        'width',
        0.3,
        4,
        0.05,
    ).name('Ширина');

    shape.add(
        petalSettings,
        'shape',
        0.1,
        2,
        0.01,
    ).name('Форма');

    shape.add(
        petalSettings,
        'curvature',
        -2,
        2,
        0.01,
    ).name('Изгиб');

    shape.add(
        petalSettings,
        'cup',
        -1,
        1,
        0.01,
    ).name('Чаша');

    shape.add(
        petalSettings,
        'curl',
        -2,
        2,
        0.01,
    ).name('Заворот');

    shape.add(
        petalSettings,
        'twist',
        -Math.PI,
        Math.PI,
        0.01,
    ).name('Скручивание');

    shape.add(
        petalSettings,
        'waveAmplitude',
        0,
        0.3,
        0.001,
    ).name('Волнистость');

    shape.add(
        petalSettings,
        'waveFrequency',
        1,
        20,
        1,
    ).name('Частота волн');

    const colors = petal.addFolder('Окраска');

    colors.addColor(
        petalSettings,
        'baseColor',
    ).name('Основание');

    colors.addColor(
        petalSettings,
        'middleColor',
    ).name('Середина');

    colors.addColor(
        petalSettings,
        'tipColor',
    ).name('Кончик');

    colors.addColor(
        petalSettings,
        'centerColor',
    ).name('Сердцевина');

    const typography = petal.addFolder('Символы');

    typography.add(
        petalSettings,
        'glyphSize',
        0.02,
        0.2,
        0.001,
    ).name('Размер');

    typography.add(
        petalSettings,
        'letterSpacing',
        0.015,
        0.1,
        0.001,
    ).name('Межбуквенный интервал');

    typography.add(
        petalSettings,
        'lineSpacing',
        0.02,
        0.15,
        0.001,
    ).name('Межстрочный интервал');

    const spots = petal.addFolder('Штрихи и крапинки');

    const spotSettings = petalSettings.spots;

    spots.add(
        spotSettings,
        'enabled',
    ).name('Включить');

    spots.add(
        spotSettings,
        'count',
        0,
        100,
        1,
    ).name('Количество');

    spots.addColor(
        spotSettings,
        'color',
    ).name('Цвет');

    spots.add(
        spotSettings,
        'length',
        0.01,
        0.3,
        0.005,
    ).name('Длина');

    spots.add(
        spotSettings,
        'width',
        0.005,
        0.15,
        0.005,
    ).name('Ширина');

    spots.add(
        spotSettings,
        'intensity',
        0,
        1,
        0.01,
    ).name('Интенсивность');

    spots.add(
        spotSettings,
        'start',
        0,
        1,
        0.01,
    ).name('Начало');

    spots.add(
        spotSettings,
        'end',
        0,
        1,
        0.01,
    ).name('Конец');

    spots.add(
        spotSettings,
        'spread',
        0,
        1,
        0.01,
    ).name('Разброс');

    spots.add(
        spotSettings,
        'irregularity',
        0,
        0.9,
        0.01,
    ).name('Вариативность');

    const veins = petal.addFolder('Прожилки');

    const veinSettings = petalSettings.veins;

    veins.add(
        veinSettings,
        'enabled',
    ).name('Включить');

    veins.add(
        veinSettings,
        'count',
        1,
        21,
        2,
    ).name('Количество');

    veins.addColor(
        veinSettings,
        'color',
    ).name('Цвет');

    veins.add(
        veinSettings,
        'intensity',
        0,
        1,
        0.01,
    ).name('Интенсивность');

    veins.add(
        veinSettings,
        'thickness',
        0.005,
        0.15,
        0.005,
    ).name('Толщина');

    veins.add(
        veinSettings,
        'curvature',
        0,
        0.4,
        0.01,
    ).name('Изгиб');

    veins.add(
        veinSettings,
        'centerIntensity',
        0,
        1,
        0.01,
    ).name('Центральная жилка');

    const coloring = petal.addFolder('Детализация окраски');

    const coloringSettings = petalSettings.coloring;

    coloring.add(
        coloringSettings,
        'noiseStrength',
        0,
        0.5,
        0.005,
    ).name('Неоднородность');

    coloring.addColor(
        coloringSettings,
        'edgeColor',
    ).name('Цвет краёв');

    coloring.add(
        coloringSettings,
        'edgeStrength',
        0,
        1,
        0.01,
    ).name('Светлые края');

    coloring.add(
        coloringSettings,
        'edgeWidth',
        0.01,
        0.6,
        0.01,
    ).name('Ширина края');

    coloring.add(
        coloringSettings,
        'centerStrength',
        0,
        1,
        0.01,
    ).name('Сердцевина');

    coloring.add(
        coloringSettings,
        'centerWidth',
        0.05,
        1.5,
        0.01,
    ).name('Ширина сердцевины');

    coloring.add(
        coloringSettings,
        'centerLength',
        0.05,
        1,
        0.01,
    ).name('Длина сердцевины');

    petal.onChange(scheduleRebuild);
}

function addCenterControls(
    gui: GUI,
    flowerSettings: FlowerConfig,
    rebuild: () => void,
    setBloomProgress: (progress: number) => void,
) {
    const center = gui.addFolder('Сердцевина').close();
    const motion = center.addFolder('Синхронизация');
    const { stamen, pistil, motion: timing } = flowerSettings.center;
    motion.add(timing, 'start', 0, 0.8, 0.01).name('Начало раскрытия');
    motion.add(timing, 'closedSpread', 0.15, 1, 0.01).name('Размах в бутоне');
    motion.add(timing, 'closedHeight', 0.5, 1, 0.01).name('Высота в бутоне');
    motion.onChange(() => setBloomProgress(flowerSettings.bloomProgress));

    const filaments = center.addFolder('Тычинки').close();
    filaments.add(stamen, 'length', 0.8, 3.6, 0.01).name('Длина нити');
    filaments.add(stamen, 'spread', 0.25, 1.5, 0.01).name('Размах тычинок');
    filaments.add(stamen, 'curvature', 0, 0.5, 0.01).name('Изгиб нити');
    filaments.add(stamen, 'baseRadius', 0.02, 0.2, 0.005).name('Радиус основания');

    const pistilFolder = center.addFolder('Пестик').close();
    pistilFolder.add(pistil, 'length', 1, 4, 0.01).name('Длина пестика');
    pistilFolder.add(pistil, 'bend', -0.3, 0.3, 0.005).name('Изгиб пестика');
    for (const [folder, settings] of [[filaments, stamen], [pistilFolder, pistil]] as const) {
        folder.add(settings, 'glyphSize', 0.02, 0.09, 0.001).name('Размер букв');
        folder.add(settings, 'glyphSpacing', 0.015, 0.07, 0.001).name('Шаг букв');
        folder.addColor(settings, 'baseColor').name('Основание');
        folder.addColor(settings, 'tipColor').name('Кончик');
    }

    const heads = center.addFolder('Пыльники').close();
    const { anther } = stamen;
    heads.add(anther, 'length', 0.15, 1, 0.01).name('Длина пыльника');
    heads.add(anther, 'width', 0.06, 0.3, 0.005).name('Ширина');
    heads.add(anther, 'depth', 0.05, 0.25, 0.005).name('Толщина');
    heads.add(anther, 'tilt', -45, 45, 1).name('Наклон, °');
    heads.add(anther, 'grooveDepth', 0, 0.8, 0.01).name('Бороздка');
    heads.add(anther, 'count', 100, 1500, 10).name('Число символов');
    heads.add(anther, 'glyphSize', 0.015, 0.07, 0.001).name('Размер символов');
    heads.add(anther, 'pollenFraction', 0, 1, 0.01).name('Доля пыльцы');
    heads.addColor(anther, 'color').name('Цвет пыльника');
    heads.addColor(anther, 'pollenColor').name('Цвет пыльцы');

    const lobes = center.addFolder('Рыльце').close();
    const { stigma } = pistil;
    lobes.add(stigma, 'spread', 0.07, 0.35, 0.005).name('Размах лопастей');
    lobes.add(stigma, 'height', 0.04, 0.25, 0.005).name('Высота лопастей');
    lobes.add(stigma, 'radius', 0.01, 0.06, 0.001).name('Толщина лопастей');
    lobes.add(stigma, 'glyphSize', 0.02, 0.055, 0.001).name('Размер символов');
    lobes.addColor(stigma, 'color').name('Основание');
    lobes.addColor(stigma, 'edgeColor').name('Края');
    for (const folder of [filaments, pistilFolder, heads, lobes]) {
        folder.onChange(rebuild);
    }
}


function addFlowerControls(
    gui: GUI,
    flowerSettings: FlowerConfig,
    scheduleRebuild: () => void,
    rebuildCenter: () => void,
    setBloomProgress: (progress: number) => void,
) {
    const flower = gui;

    flower.add(
        flowerSettings,
        'bloomProgress',
        0,
        1,
        0.001,
    )
        .name('Раскрытие')
        .onChange((value: number) => {
            setBloomProgress(value);
        });

    const seedController = flower.add(
        flowerSettings,
        'seed',
        1,
        9999,
        1,
    )
        .name('Seed цветка')
        .onChange(scheduleRebuild);

    flower.add({
        randomize: () => seedController.setValue(Math.floor(Math.random() * 9999) + 1),
    }, 'randomize').name('Новый рисунок');

    addCenterControls(gui, flowerSettings, rebuildCenter, setBloomProgress);

    const types = {
        'Внешний': 'outer',
        'Верхний внутренний': 'innerUpper',
        'Нижний внутренний': 'innerLower',
    } as const;
    const selection = { type: 'innerUpper' };
    const selector = flower.add(selection, 'type', types).name('Тип лепестка');

    // У каждого типа свои контроллеры, чтобы сброс работал и для скрытых настроек.
    const panels = Object.values(types).map(type => {
        const panel = gui.addFolder('🌸 Лепесток');
        addPetalControls(panel, flowerSettings.petals[type], scheduleRebuild);
        return { type, panel };
    });
    const showSelection = () => {
        for (const { type, panel } of panels) panel.show(type === selection.type);
    };
    selector.onChange(showSelection);
    showSelection();
}
