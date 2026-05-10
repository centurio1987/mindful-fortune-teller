// Type declarations for lunar-javascript (untyped package)
declare module "lunar-javascript" {
  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar;
    static fromDate(date: Date): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getLunar(): Lunar;
  }

  export class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    isLeap(): boolean;
    getSolar(): Solar;
    getSolarTermTable(): unknown;
  }

  export class SolarTerm {
    static fromIndex(year: number, index: number): SolarTerm;
    getSolar(): Solar;
    getName(): string;
    getIndex(): number;
  }
}
