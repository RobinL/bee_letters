import { generateProblem, getYearLevels } from 'maths-game-problem-generator';
import { maps, habitats } from '../maps.js';
import { ENDINGS } from '../garden/planting.js';

export const years = getYearLevels();

export function nextProblem(yearLevel, previous, generate = generateProblem) {
    // Some year groups also offer mixed numbers, comparisons and symbolic
    // fractions. Only deal problems that can be solved on the number pad.
    for (let attempt = 0; attempt < 20; attempt++) {
        const { expression, formattedAnswer } = generate({ yearLevel });
        if (expression !== previous && /^\d+(\.\d+)?$/.test(formattedAnswer)) {
            return { expression, answer: String(formattedAnswer) };
        }
    }
    const { expression, formattedAnswer } = generateProblem({ yearLevel, type: 'addition' });
    return { expression, answer: String(formattedAnswer) };
}

export function correct({ answer }, entry) {
    // Compare the generator's display precision. Reject partial parses,
    // especially an empty string for zero or a second decimal point.
    return /^(?:\d+\.?\d*|\.\d+)$/.test(entry) && Number(entry) === Number(answer);
}

export function savedMaths(text) {
    try {
        const round = JSON.parse(text);
        const { map, background, seed, ending, matches, year, total, problem } = round;
        if (!Object.hasOwn(maps, map) || (map === 'jungle' && !habitats.includes(background)) ||
            seed !== (seed >>> 0) || (map === 'garden' && !ENDINGS.includes(ending)) ||
            !years.includes(year) || ![9, 18, 27].includes(total) ||
            !Array.isArray(matches) || !matches.length || matches.length >= total ||
            !matches.every(m => typeof m.style === 'string' && m.slot >= 0 && m.slot < 5) ||
            typeof problem.expression !== 'string' || !/^\d+(\.\d+)?$/.test(problem.answer)) return null;
        return round;
    } catch {
        return null;
    }
}
