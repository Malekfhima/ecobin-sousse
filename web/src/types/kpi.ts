export interface Kpis {
  routesFinished: number;
  binsAvoided: number;
  kmSaved: number;
  fuelSavedL: number;
  fireReactionSeconds: number | null;
  fillHistory7d: Array<{ day: string; avgFill: number }>;
}
