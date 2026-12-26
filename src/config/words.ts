export const flowerWords = {
    personal: [
        'Лиза',
        'Для Лизы'
    ],

    compliments: [
        'красивая',
        'милая',
        'нежная',
        'чудесная',
        'прекрасная',
        'очаровательная',
        'добрая',
        'удивительная',
        'искренняя',
        'талантливая',
        'смешная',
    ],

    feelings: [
        'улыбка',
        'тепло',
        'нежность',
        'радость',
        'уют',
        'счастье',
        'вдохновение',
        'смех',
        'бабочки',
    ],

    flowers: [
        'альстромерия',
        'лилия',
        'alstroemeria',
        'lily',
        'bloom',
    ],

    symbols: [
        '♡', '✧', '✦', '⋆',
        '·', '.', ':', '+', '*', '~',
    ],
} as const;

export type WordCategory = keyof typeof flowerWords;

export const allWords = Object.values(flowerWords).flat();

export const uniqueGlyphs = [
    ...new Set([' ', ...allWords.join('')]),
];