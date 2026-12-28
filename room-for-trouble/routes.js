// Waypoints are actual arrival points, not the centers of bounding boxes.
export const routes = {
  'Bloom Depot': [26,1,51], 'Baggage Returns': [33,1,36.5],
  'Home': [0,1,-5], 'Train': [0,1,32], 'Goat Field': [32,1,-5],
  'Gum Garden': [-39,1,7], 'Deep End': [43,-9,67],
  'Court': [-87,6,24], 'Track 2': [0,20,100], 'Needle': [-14,47,-28],
  'Big Block': [0,99,-215], 'Greenhouse': [-18,11,-113], 'Playground': [15,1,22]
};
export function destination(name, eye) {
  // Follow the platform around the bench before turning toward the plants.
  if ((name === 'Bloom Depot' || name === 'Baggage Returns') &&
      eye[0] < 18 && eye[0] >= -16 && eye[2] >= 29 && eye[2] <= 42) return [22,1,37];
  return routes[name];
}
