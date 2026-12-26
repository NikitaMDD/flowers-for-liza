export class SeededRandom {
    private state: number;

    constructor(seed: number) {
        this.state = seed >>> 0;
    }

    public next(): number {
        this.state = (
            this.state + 0x6D2B79F5
        ) >>> 0;

        let value = this.state;

        value = Math.imul(
            value ^ (value >>> 15),
            value | 1,
        );

        value ^= value + Math.imul(
            value ^ (value >>> 7),
            value | 61,
        );

        return (
            (value ^ (value >>> 14)) >>> 0
        ) / 4294967296;
    }

    public range(
        min: number,
        max: number,
    ): number {
        return min + this.next() * (max - min);
    }

    public integer(
        min: number,
        max: number,
    ): number {
        return Math.floor(
            this.range(min, max + 1),
        );
    }

    public chance(probability: number): boolean {
        return this.next() < probability;
    }
}