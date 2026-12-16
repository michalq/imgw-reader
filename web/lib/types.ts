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
};

export type MonthlyPrecipitation = {
  year: number;
  month: number;
  avgDaily: number;
  total: number;
  /** Days with data in that month; used to drop incomplete months. */
  days: number;
};
