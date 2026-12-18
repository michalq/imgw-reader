export type Station = {
  id: string;
  name: string;
  oldest: string;
  newest: string;
};

export type YearlyTemperature = {
  year: number;
  avg: number;
  min: number;
  max: number;
  /** Days with max temperature above 10 / 20 / 25 °C. */
  above10: number;
  above20: number;
  above25: number;
  /** Days with min temperature below 0 °C. */
  frostDays: number;
};

export type MonthlyTemperature = {
  year: number;
  month: number;
  avg: number;
  /** Days with data in that month; used to drop incomplete months. */
  days: number;
};

export type MonthlyPrecipitation = {
  year: number;
  month: number;
  avgDaily: number;
  total: number;
  /** Days with data in that month; used to drop incomplete months. */
  days: number;
};
