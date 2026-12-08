// Postcard Planet — static data: simplified continents (lon,lat), mystery places, countries, achievements.
const P = (s) => s.split(' ').map((p) => p.split(',').map(Number));
export const LAND = [
  // North America
  '-168,66 -162,70 -156,71.3 -141,69.6 -128,70 -117,68.8 -108,68.5 -95,68 -90,69 -82,69.5 -81,66 -87,64 -93,61 -94,58.5 -88,56.5 -82,55 -79,51.5 -77,55.5 -78,59 -77,62 -72,61 -65,60 -61,56 -56,52 -60,50 -65,49 -64,46.5 -61,45.5 -66,44 -70,43.5 -70,41.7 -74,40.5 -76,38 -76,35 -78.5,33.8 -81,31.5 -80,27 -80.4,25.2 -81.8,26.5 -83,29 -85,29.7 -89,30.2 -90,29.2 -94,29.6 -97.3,27.5 -97.7,24 -97.5,21.5 -96,19 -94.5,18.2 -91,18.8 -90.4,21 -87,21.5 -87.8,18.4 -88.3,16 -84,15.8 -83.3,14 -83.6,11 -82,9 -79.5,9.4 -77.4,8.6 -78,7.2 -80,7.5 -81,8 -85.8,10.6 -87.5,13 -91.5,14 -94.5,16 -96.5,15.7 -101,17.5 -105.5,20 -105.7,22.5 -109,25.5 -112.5,29.5 -114.7,31.7 -112,28 -110,23 -112,24.8 -114.2,28 -117,32.5 -118.5,34 -121,35 -122.5,37.5 -124,40.5 -124.5,43 -124,46.5 -124.7,48.4 -123,49 -127,50.5 -130.5,54.5 -133,57 -137,58.5 -141,60 -146,60.5 -150,59.5 -152,58 -156,57 -160,55.5 -164,54.6 -158.5,57 -157.5,59 -162,58.7 -165,60.5 -165,62.5 -161,64.5 -166,64.6',
  '-73,78 -60,82 -35,83.5 -20,82 -18,77 -20,72 -22,70 -32,68 -40,65 -43,60 -48,61 -52,64.5 -54,68 -55,71 -60,76 -68,76.5',
  '-82,73.7 -71,71 -62,66.5 -65,63 -72,62.7 -78,64.4 -73,67.5 -80,69.5 -89,70.5 -89,73',
  '-125,72 -118,76 -105,73.5 -101,72.5 -101,69 -113,68.5 -119,71',
  '-90,76.5 -80,76.5 -74,79 -62,82 -70,83 -90,81.5 -95,78', '-92,76 -80,76.5 -82,74.5 -92,74.5',
  '-85,21.9 -82,23.1 -77.5,22 -74.2,20.2 -77.7,19.9 -80,21.7 -82.5,21.5', '-74.5,18.4 -72.8,19.9 -69.9,19.7 -68.3,18.6 -71.5,17.6',
  '-156,19 -155,19.5 -155.8,20.2 -158.3,21.6 -157.6,21.2',
  // South America
  '-77.4,8.6 -75.5,10.5 -72,12 -71.5,10.5 -68,10.5 -63,10.6 -61,10 -58,7 -54,5.8 -51,4 -50,1.7 -48.5,-1 -44,-2.5 -40,-2.8 -35,-5.2 -34.8,-7.5 -35.3,-9.5 -37,-11 -39,-14 -39,-17.5 -40.5,-20.5 -42,-23 -45,-23.7 -48.5,-26 -48.6,-28.5 -52,-32 -53.5,-34 -56.5,-35 -57.5,-38 -62,-39 -62.5,-40.8 -65,-41 -64.5,-42.5 -67.5,-46 -66,-47.5 -69,-51 -68.5,-52.4 -67.5,-54.8 -71,-55 -74.5,-52 -75.5,-48 -74,-44 -73.5,-39 -73.5,-37 -71.6,-33 -71.5,-28 -70.5,-23 -70.2,-18.5 -75,-15.5 -77,-12 -79.5,-7 -81.2,-5 -80,-2 -80.5,0 -79,1.5 -77.3,4 -77.5,7',
  // Eurasia
  '-8.9,37 -9.5,38.7 -8.8,42 -9.3,43 -8,43.7 -1.5,43.4 -1.2,46 -2.5,47.3 -4.7,48.4 -1.5,48.7 1.5,50.2 3,51.2 4.5,52.5 5.5,53.4 8.5,53.6 8.5,55.5 8.2,57 10.5,57.7 10.5,56 12.5,54.5 14,54 18,54.8 21,55 21,57 24.3,57.2 24.4,58.4 23.5,59.2 28,59.6 30,60 28,60.5 25,60.2 22.5,60.3 21.5,61.5 21.5,63 25,65 24.2,65.8 22,65.6 19,63.5 17.5,61 19,59.8 17,58.6 16.5,57 14.3,55.5 12.8,55.6 11.8,58 10.5,59.2 8,58 5.5,58.8 5,61 7,62.5 11,64.5 14,67 17,69 21,70 26,71 30,70 33,69.3 41,67 40.5,65 44,66.2 44,68.5 53,68.5 58,68.5 60,69.5 66,69 68,71.5 73,72.8 73.5,68.5 78,72 80.5,73.5 87,74.5 95,76 104,77.7 113,73.5 120,73 129,72 131,71 140,72.5 150,71.5 160,70 170,70 180,69 188,66 186,64.5 181,65 179,62.5 173,61 170,60 164,59.8 162,58 163,56 160,53 156.5,51 156,55 156,57.5 158,58 163,61 160,61.3 155,59.3 151,59.2 143,59.3 138,56.5 140.5,53.5 141,49 138,46.8 134,43 130.5,42.7 129.5,40.5 129.5,37 129,35.2 126.5,34.5 126.5,37.5 124.8,40 121.5,39 121.3,40.9 118,39.2 117.8,38.2 119,37.2 122.5,37.4 120.5,36 119.2,35 120.8,32.6 121.9,30.9 121.5,29 119.5,25.5 117,23.5 113.5,22.3 110.5,21 110,20.3 108.5,21.5 106.5,20 106,18.5 108.8,15.5 109.3,12 107,10.5 105,8.8 104.8,10.4 103,11 100.5,13.5 99.2,10 100.3,7.2 103.4,4 104.3,1.4 103.5,1.3 101,2.5 98.5,8 98.3,12 97.6,16.5 94.5,16 94,19 92,21.8 90.5,22 88,22 86.8,21 85,19.5 82.3,16.6 80.3,15.5 79.9,10.3 77.5,8.1 76.3,9.5 74.8,13 73.4,16 72.8,19 72.6,21.5 70.2,21 68.8,22.5 67,24.8 61.5,25.2 57.5,25.8 56.4,27.1 54,26.6 51.4,27.9 50.2,29.8 48,30 48.5,28 50,26 51.5,25 51.6,24.2 53,24.1 56,26 56.4,24.5 58.5,23.6 59.8,22.5 58.5,20.5 57.7,18.9 55.5,17.5 52,15.8 49,14.1 45,12.8 43.4,12.7 42.7,15.5 40.8,19.5 38.5,23.5 36.5,26 35.2,28 34.9,29.5 34.2,31.3 35,33 36,35.8 36.2,36.6 34,36.3 30.5,36.3 28,36.8 26.5,39 26.2,40.5 24,40.8 22.8,40.4 23.9,38.2 22.5,36.5 21.6,37 21.1,38.5 19.4,40.3 19.5,42 16.5,43.5 13.7,45.6 12.3,45.3 12.4,44.2 14,42.6 16,41.4 18.5,40.2 17,39 16.6,38 15.7,38 16.2,39.5 15.6,40 14.2,40.8 12.5,41.7 11,42.4 10.3,43.7 8.8,44.4 7.5,43.8 6,43.1 4.6,43.4 3,43.2 3.2,41.9 0.9,41 0,39.5 -0.5,38.3 -2,36.7 -4.5,36.7 -5.6,36 -6.4,36.8 -7.5,37.2',
  '-5.7,50 1.4,51.2 1.7,52.7 0,53.5 -1.5,55.5 -2,57.5 -3.2,58.6 -5,58.6 -6.2,57.3 -5.6,55.4 -4.8,54.8 -3.2,54.2 -3,53.3 -4.5,52.8 -5.2,51.7 -3.3,51.4',
  '-6,52 -6,54 -7.5,55.3 -10,54.2 -10.3,51.8 -8,51.5', '-24,65.5 -22,66.4 -16,66.5 -13.5,65.2 -15,64.3 -18.5,63.4 -22.5,63.8',
  '12.4,38 15.6,38.3 15.1,36.7', '8.4,39 9.6,39.2 9.6,41 8.2,41', '23.5,35.3 26.3,35.3 26,35 23.6,35.1',
  '53,71 55,73.5 61,76 68.5,76.9 58,73.5 57,70.6', '11,78.5 16,80 27,80.2 22,78 17,76.6',
  '130.9,34 132.5,35.5 136,35.7 137,37 139.5,38.2 140,40 141.5,41.4 142,39.5 141,36.9 140.8,35.4 139.8,35 138.5,34.6 137,34.6 135.2,33.6 133,34.3 131,33.9',
  '129.6,33.3 131.4,34 131.8,32.8 131,31.3 130.2,31.2', '132.5,33 134.7,33.8 134.3,34.3 133,34', '140,41.5 140.5,43.3 141.7,45.4 144.5,44 145.5,43.3 143.3,42 141,42.3',
  '142,46 143.5,46.5 143,49.5 143,54 142.5,54.3 142,51.5 141.8,48', '120.1,23 121,25.2 122,25 120.9,22', '108.7,19.5 110.5,20.2 111,19.6 109.5,18.2',
  '79.8,8 80.2,9.8 81.8,7.2 80.6,6', '120,18.5 122.2,18.5 122,16 124,13 121,13.8 120.5,15', '122,7 124,9 126.5,9 126,6.3 125,5.8', '122.5,11.8 125.2,12.5 125.8,10 123,9.5',
  '109,1.5 111,2.8 113.5,4.4 116,7 117.5,5.5 119,5 118,1 117.5,0 116.5,-2 116,-4 114.5,-3.6 110.3,-3 109,-0.5',
  '95.3,5.6 97.5,5.2 100.5,2 104,-1.2 106,-3.2 105.8,-5.8 104.5,-5.8 102,-4 100,-1 98.5,1.7',
  '105.2,-6.8 106,-6 110.5,-6.7 112.5,-6.9 114.5,-7.8 114,-8.6 111,-8.2 108,-7.8 105.8,-7', '114.4,-8.1 115.7,-8.4 115.2,-8.8',
  '118.8,-3 119.5,0.2 120.3,0.9 124.9,1.6 121,0.4 121.5,-1 123.3,-0.9 121.5,-2 123,-5 120.4,-5.6 119.4,-5.5',
  '131,-1 134,-0.8 138,-1.6 141,-2.6 145.7,-5 147.5,-6.2 148,-8 150.5,-10.5 147,-10 146,-8 143.5,-9 142.5,-9.4 141,-9.1 139,-8.1 138,-5.4 135,-4.4 133,-4 132,-2.8',
  // Australia & NZ
  '113.5,-22 114,-26 115,-30 115.1,-33.6 117.8,-35 121,-33.8 124,-33 126,-32.3 129,-31.6 131.5,-31.5 134,-32.5 135.6,-34.8 137.5,-33 137.8,-35.6 140,-37.5 143.5,-38.8 146.3,-39.1 148,-37.8 150,-37.2 150.8,-34.5 152.5,-32 153.6,-28.5 153,-25.5 150.8,-22.6 149,-21 146.3,-18.8 145.3,-15 143.5,-14 142.5,-10.7 141.6,-13 141.5,-16.7 140.5,-17.6 139.3,-17.4 137,-15.8 135.5,-14.8 136.8,-12.2 133,-11.3 130.4,-12.3 129.5,-14.8 127,-14 125,-15 123.5,-17 122.2,-18 121,-19.6 117,-20.7 114.5,-21.8',
  '144.6,-40.7 148.3,-40.9 148,-43.2 146.5,-43.6 145.2,-42.2',
  '172.7,-34.4 174.8,-36.8 176,-37.6 178.5,-37.7 177.5,-39.3 176.8,-40.2 175.2,-41.6 174.6,-41.2 175,-39.8 173.8,-39.2 174.6,-37.5',
  '172.8,-40.5 174.3,-41.7 173,-43.8 171.2,-44.5 170.6,-45.9 169,-46.6 166.5,-46 167,-45 168.5,-44 170.8,-42.7 172.2,-41.5',
  // Africa
  '-17,21 -16,24 -14.5,26.2 -13,27.6 -9.8,29.8 -9.8,32 -8.5,33.3 -6.8,34 -5.9,35.8 -2,35.1 1,36.5 3.5,36.8 7.5,37 10.3,37.2 11,36.8 10.5,35.8 11.1,35.2 10.1,34.3 11.2,33.2 15.3,32.3 18.5,30.4 20.1,31 20,32.3 22,32.9 25,31.8 29,30.9 31.5,31.5 32.6,31.1 34.2,31.3 34.9,29.5 34.3,27.8 33.6,28.3 32.6,29.8 33.5,27 35.5,24 37.2,21 38.5,18 39.7,15.2 41.6,13.5 43.3,12.4 44,10.4 46,10.7 51.2,11.9 51,10.4 49.5,6.8 47.6,4.2 43.5,0.4 41.6,-1.7 40,-3.3 39,-6 39.3,-8 40.4,-10.5 40.6,-15 37.5,-17.8 35,-20 35.5,-22.1 35.6,-23.9 32.9,-25.8 32.6,-28.6 30.6,-31 27.5,-33.5 25.6,-34 22.5,-34 20,-34.8 18.4,-34.1 18.2,-32.5 17.3,-30.5 15.2,-26.6 14.4,-22.8 13.2,-20 11.8,-17.2 11.8,-15 13.6,-12 13.2,-9 12.2,-6 12.2,-5 9.7,-2.5 9.3,0 9.8,3 8.5,4.5 6,4.3 4.5,6.3 1.5,6.1 -2,4.8 -4.5,5.2 -7.5,4.4 -9.5,5.6 -11.5,6.9 -13.3,8.5 -14.8,10.8 -16.7,12.4 -17.5,14.7 -16.5,16.2 -16,18.5 -16.5,19.6',
  '49.3,-12 50.5,-15.5 49.5,-17.7 47.2,-24.9 45.2,-25.6 43.6,-23.4 43.3,-21.6 44.4,-20 44,-17 46.3,-15.8 48,-13.6', '39.2,-5.7 39.6,-6.4 39.4,-6.5',
  // Antarctica
  '-180,-78 -160,-77 -150,-76 -140,-74.5 -120,-73.5 -100,-73 -80,-73 -65,-65 -60,-63.5 -58,-64.5 -62,-68 -60,-74 -45,-78 -30,-77 -20,-73 0,-70 20,-70 40,-69 60,-67 80,-67 100,-66 120,-66.5 140,-66.5 160,-70 170,-72 180,-78 180,-90 -180,-90',
].map(P);
export const WATER = [
  '27.7,42.5 28,41.3 29,41.1 31.2,41.1 33,42 36,41.7 38.5,40.9 41.5,41.5 41.6,42.5 39.5,43.5 37.5,44.7 38.5,46.8 36.6,45.2 33.6,44.4 32.5,45.3 33.6,46 30.8,46.5 29.7,45.3 28.6,44.3 27.6,43',
  '46.7,44.8 47.5,45.6 49.5,46.5 51.5,47 53,46.7 53.1,45.3 51.3,44.5 50.5,44.3 51.3,43.3 52.8,41.7 54,40.8 53.8,39 53.9,37.4 51,36.8 49,37.6 48.9,38.4 49.5,40.3 48.6,41.8 47.4,43',
  '-90,48.5 -84,46.5 -79.5,43.5 -82.5,42 -87.5,41.7 -88,46', // Great Lakes (rough)
].map(P);

// Daily Mystery Destination pool: [name, country, lat, lon, clue1..clue4]
export const MYSTERY = [
  ['Reykjavik', 'Iceland', 64.15, -21.94, 'Northern lights dance over this capital in winter.', 'It is the northernmost capital of a sovereign state.', 'Geothermal pools keep locals warm all year.', 'Its island sits on the Mid-Atlantic Ridge.'],
  ['Marrakech', 'Morocco', 31.63, -7.99, 'Storytellers and snake charmers fill a huge open-air square.', 'Snowy mountains are visible from its rooftops.', 'It is nicknamed "the Red City".', 'Sweet mint tea is served in every riad.'],
  ['Buenos Aires', 'Argentina', -34.6, -58.38, 'Tango was born in its port neighbourhoods.', 'It sits on one of the widest river estuaries on Earth.', 'One of its avenues has up to 14 lanes of traffic.', 'Locals are called porteños.'],
  ['Kyoto', 'Japan', 35.01, 135.77, 'Thousands of orange gates line a mountain path here.', 'It has more than 1,600 temples.', 'It was an imperial capital for over a thousand years.', 'Its Gion district is known for traditional tea houses.'],
  ['Istanbul', 'Türkiye', 41.01, 28.98, 'This city spans two continents.', 'A strait here links the Black Sea to the Sea of Marmara.', 'Its Grand Bazaar has around 4,000 shops.', 'It was once called Constantinople.'],
  ['Nairobi', 'Kenya', -1.29, 36.82, 'Giraffes roam a national park right next to its skyscrapers.', 'It is close to the equator yet cool thanks to its altitude.', 'Its name comes from a Maasai phrase meaning "cool water".', 'It is a classic starting point for East African safaris.'],
  ['Mexico City', 'Mexico', 19.43, -99.13, 'It was built on a lake island of an ancient empire.', 'Colourful boats glide along canals in its south.', 'It sits more than 2,200 m above sea level.', 'Parts of the city sink a little every year.'],
  ['Vancouver', 'Canada', 49.28, -123.12, 'Mountains, ocean and rainforest meet in this city.', 'A huge forested park fills a peninsula downtown.', 'Seaplanes take off from its harbour.', 'It lies on the Pacific coast, close to a southern border.'],
  ['Havana', 'Cuba', 23.11, -82.37, 'Classic 1950s cars cruise its streets.', 'A long seaside promenade called the Malecón runs along it.', 'It is the capital of the largest Caribbean island.', 'Salsa music drifts out of its colourful old town.'],
  ['Lisbon', 'Portugal', 38.72, -9.14, 'Yellow trams rattle up its steep hills.', 'Custard tarts were first made in a monastery here.', 'It is the westernmost capital of mainland Europe.', 'A huge earthquake reshaped it in 1755.'],
  ['Prague', 'Czechia', 50.08, 14.44, 'An astronomical clock from 1410 still ticks in its old town.', 'A statue-lined stone bridge crosses its river.', 'It is nicknamed "the City of a Hundred Spires".', 'A vast castle complex overlooks its rooftops.'],
  ['Bangkok', 'Thailand', 13.76, 100.5, 'Its full ceremonial name is one of the longest place names in the world.', 'Golden temples line its main river.', 'Three-wheeled tuk-tuks buzz through its streets.', 'Floating markets sell fruit from boats nearby.'],
  ['Auckland', 'New Zealand', -36.85, 174.76, 'The city is built over dozens of volcanic cones.', 'It is nicknamed "the City of Sails".', 'It sits on a narrow isthmus between two harbours.', 'It is in the country\'s North Island.'],
  ['Amsterdam', 'Netherlands', 52.37, 4.9, 'There are more bicycles here than residents.', 'A ring of 17th-century canals circles its centre.', 'Many tall narrow houses lean on wooden foundations.', 'Much of its country lies below sea level.'],
  ['Kathmandu', 'Nepal', 27.72, 85.32, 'Climbers pass through here on the way to the highest peak on Earth.', 'Prayer flags flutter over giant white stupas.', 'It lies in a valley in the Himalayas.', 'Its country has a non-rectangular flag.'],
  ['Ushuaia', 'Argentina', -54.8, -68.3, 'It is often called the southernmost city in the world.', 'Many Antarctic cruises leave from its port.', 'The "End of the World" train runs nearby.', 'It sits on the Beagle Channel.'],
  ['Honolulu', 'USA', 21.31, -157.86, 'Surfers ride waves below a volcanic crater called Diamond Head.', 'It is on an island chain in the middle of the Pacific.', 'Flower garlands called leis greet visitors.', 'It is the only big US city in the tropics.'],
  ['Zanzibar', 'Tanzania', -6.16, 39.19, 'This "Spice Island" is famous for cloves.', 'Its Stone Town is full of carved wooden doors.', 'It lies off the coast of East Africa.', 'Dhow sailing boats glide past its beaches.'],
  ['Edinburgh', 'United Kingdom', 55.95, -3.19, 'A castle sits on an extinct volcano in the city centre.', 'It hosts the world\'s largest arts festival each August.', 'Bagpipes echo along its Royal Mile.', 'It is a capital in the north of an island.'],
  ['Bali', 'Indonesia', -8.4, 115.19, 'Emerald rice terraces climb its hillsides.', 'It is nicknamed "the Island of the Gods".', 'It belongs to the largest archipelago country on Earth.', 'Its temples sit on cliffs above the Indian Ocean.'],
  ['Québec City', 'Canada', 46.81, -71.21, 'It is one of the few walled cities north of Mexico.', 'French is the main language spoken here.', 'A castle-like hotel overlooks a mighty river.', 'Its winter carnival features a giant ice palace.'],
  ['New Orleans', 'USA', 29.95, -90.07, 'Jazz was born on its streets.', 'Iron-lace balconies decorate its French Quarter.', 'It lies near the mouth of a huge river.', 'Its Mardi Gras parades throw beads to crowds.'],
  ['Mumbai', 'India', 19.08, 72.88, 'Its film industry makes more movies than Hollywood.', 'A grand basalt arch faces its harbour.', 'Lunchbox carriers deliver thousands of meals by train.', 'It sits on the Arabian Sea.'],
  ['Copenhagen', 'Denmark', 55.68, 12.57, 'Colourful houses line its old harbour canal.', 'A small statue of a fairy-tale mermaid sits by the water.', 'It has one of the oldest amusement parks in the world.', 'Locals cycle everywhere, even in winter.'],
  // landmark destinations (world expansion) — same format: [name, country, lat, lon, clue1..clue4]
  ['Hoàn Kiếm Lake', 'Vietnam', 21.0287, 105.8524, 'A red wooden bridge leads to a temple on a little island in this lake.', 'Legend says a golden turtle took back a magic sword here.', 'A small tower stands on a tiny islet in the middle of the water.', 'It lies in the heart of a capital on the Red River delta.'],
  ['Golden Bridge', 'Vietnam', 15.9951, 107.9966, 'Two enormous weathered hands hold up a golden walkway.', 'You ride a long cable car up into the mountains to reach it.', 'Clouds often swirl around it, about 1,400 m above the sea.', 'It is in the hills behind a beach city in central Vietnam.'],
  ['Angkor Wat', 'Cambodia', 13.4125, 103.867, 'Five towers shaped like lotus buds rise above a huge moat.', 'It appears on its country’s national flag.', 'Crowds gather before dawn to watch the sun rise behind it.', 'It is near the great lake Tonlé Sap in Southeast Asia.'],
  ['Petronas Twin Towers', 'Malaysia', 3.1579, 101.7116, 'Twin silver towers are joined by a bridge in the sky.', 'Their floor plan is shaped like an eight-pointed star.', 'They were the world’s tallest buildings until 2004.', 'They rise over a capital on the Malay Peninsula.'],
  ['Marina Bay Sands', 'Singapore', 1.2834, 103.8607, 'A giant “ship” rests on top of three tall towers.', 'Swimmers float in a rooftop pool high above the bay.', 'Glowing “supertrees” stand in a garden next door.', 'It is in a city-state about one degree north of the equator.'],
  ['Potala Palace', 'China', 29.6578, 91.1169, 'A white and red palace climbs a hill high on a plateau.', 'It has more than 1,000 rooms.', 'Its city sits around 3,650 m above sea level.', 'It is on the “Roof of the World”, north of the Himalayas.'],
  ['Gyeongbokgung Palace', 'South Korea', 37.5796, 126.977, 'Painted eaves curve above the stone courtyards of a royal palace.', 'Visitors in traditional dress get in for free.', 'Guards in bright costumes change shifts at its gate.', 'Mountains rise behind it in a capital on the Han River.'],
  ['Burj Khalifa', 'United Arab Emirates', 25.1972, 55.2744, 'The tallest building on Earth rises here.', 'Its Y-shaped plan was inspired by a desert flower.', 'A dancing fountain shoots water up at its foot every evening.', 'It stands near the shore of a warm gulf in the Arabian desert.'],
  ['Mount Everest', 'Nepal', 27.9881, 86.925, 'No point on Earth is higher above sea level.', 'Two climbers first stood on top of it in 1953.', 'Fossils of sea creatures are found near its summit.', 'It lies on the border of a Himalayan country with a non-rectangular flag.'],
  ['Hawa Mahal', 'India', 26.9239, 75.8267, 'A pink honeycomb facade has 953 little windows.', 'Its name means “Palace of the Winds”.', 'Royal ladies once watched street festivals from behind its screens.', 'It is in the “Pink City” of a large South Asian country.'],
  ['Petra', 'Jordan', 30.3222, 35.4515, 'An ancient city carved into rose-red cliffs.', 'You enter through a narrow canyon called the Siq.', 'The Nabataeans built it over 2,000 years ago.', 'It is in a desert country east of the Dead Sea.'],
  ['Hagia Sophia', 'Türkiye', 41.0086, 28.9802, 'A giant dome seems to float on a ring of 40 windows.', 'It was finished in 537 and was the world’s largest cathedral for nearly 1,000 years.', 'Four slender minarets stand around it.', 'It stands in a city that spans two continents.'],
  ['Sagrada Família', 'Spain', 41.4036, 2.1744, 'Building began in 1882 and is still not finished.', 'Its columns branch out like a stone forest.', 'Its architect is buried in its crypt.', 'It is in a Mediterranean city full of curvy modernist buildings.'],
  ['Neuschwanstein Castle', 'Germany', 47.5576, 10.7498, 'A fairy-tale castle perches above an Alpine gorge.', 'A dreamy king began building it in 1869 but never saw it finished.', 'It helped inspire famous animated movie castles.', 'It is near the Austrian border in a southern German state.'],
  ['Brandenburg Gate', 'Germany', 52.5163, 13.3777, 'Four horses pull a chariot on top of this gate.', 'Napoleon once carried its statue off to Paris.', 'For decades it stood beside a wall that divided a city.', 'It is in a capital on the River Spree.'],
  ['St Basil’s Cathedral', 'Russia', 55.7525, 37.6231, 'Colourful onion domes crown a famous square.', 'It was built in the 1550s for a tsar known as “the Terrible”.', 'Its city’s metro stations look like underground palaces.', 'It is in the capital of the largest country by area.'],
  ['Parthenon', 'Greece', 37.9715, 23.7267, 'A marble temple to the goddess of wisdom crowns a rocky hill.', 'Its columns bulge slightly so they look perfectly straight from afar.', 'Gunpowder stored inside blew up part of it in 1687.', 'It overlooks a capital named after a goddess.'],
  ['Table Mountain', 'South Africa', -33.9628, 18.4098, 'A flat-topped mountain often wears a “tablecloth” of cloud.', 'Penguins waddle on a beach nearby.', 'Cable cars here spin around as they climb.', 'It lies near the southern tip of a continent.'],
  ['Mount Kilimanjaro', 'Tanzania', -3.0674, 37.3556, 'Snow and glaciers sit on its summit just south of the equator.', 'It is the highest free-standing mountain in the world.', 'Climbers walk from rainforest to an icy summit in about a week.', 'It is the highest peak of its continent, near the Kenyan border.'],
  ['Victoria Falls', 'Zimbabwe', -17.9243, 25.8572, 'Its local name means “the Smoke that Thunders”.', 'On full-moon nights a rainbow can appear in its spray.', 'It forms the largest sheet of falling water in the world.', 'It lies on the Zambezi River, between two southern African countries.'],
  ['Niagara Falls', 'Canada', 43.0799, -79.0747, 'A teacher went over it in a barrel in 1901 — and survived.', 'Boats have carried visitors into its spray since 1846.', 'It is made of three waterfalls on the border between two countries.', 'Its river links two of the Great Lakes.'],
  ['Chichén Itzá', 'Mexico', 20.6843, -88.5678, 'At the equinox a shadow snake slides down its staircase.', 'Its four stairways add up to 365 steps with the top platform.', 'Clap at its base and the echo chirps like a bird.', 'It is on a flat limestone peninsula beside the Gulf of Mexico.'],
  ['Grand Canyon', 'USA', 36.1069, -112.1129, 'A river has carved a canyon more than 1.8 km deep here.', 'Rocks at its bottom are nearly 2 billion years old.', 'Its higher rim is closed by snow every winter.', 'It is in a dry southwestern state of a large North American country.'],
  ['Iguazú Falls', 'Argentina', -25.6953, -54.4367, 'About 275 waterfalls thunder along a cliff edge nearly 3 km long.', 'Its name comes from the Guaraní words for “big water”.', 'Coatis and toucans live in the rainforest around it.', 'It is on the border between two big South American countries.'],
  ['Moai of Rapa Nui', 'Chile', -27.1258, -109.2767, 'Giant stone figures gaze inland across a remote island.', 'Some statues wear red stone topknots.', 'Fifteen statues stand in a row on one platform.', 'It is a Pacific island belonging to a long, thin South American country.'],
  ['Uluru', 'Australia', -25.3444, 131.0369, 'A huge red rock rises from a flat desert plain.', 'It glows orange and crimson at sunset.', 'Climbing it has been banned since 2019 out of respect for its traditional owners.', 'It is in the “Red Centre” of an island continent.'],
  ['Milford Sound', 'New Zealand', -44.6414, 167.8974, 'A pointed peak rises almost 1,700 m straight out of the water.', 'After rain, hundreds of temporary waterfalls pour down its cliffs.', 'It is called a sound but was really carved by glaciers.', 'It is in the southwest of a country made of two main islands.'],
];

// ISO 3166-1 alpha-2 codes (names come from Intl.DisplayNames)
export const CODES = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW GL FO GU NC PF AQ'.split(' ');
let dn = null;
try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* old browser */ }
export const countryName = (c) => { try { return (dn && dn.of(c)) || c; } catch (e) { return c; } };
export const flag = (c) => (/^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map((x) => 0x1f1a5 + x.charCodeAt(0))) : '🏳️');
export const codeFor = (name) => CODES.find((c) => countryName(c).toLowerCase() === String(name || '').toLowerCase()) || '';

export const continentOf = (lat, lon) => {
  if (lat < -60) return 'Antarctica';
  if (lon < -25) return lat > 12 ? 'North America' : 'South America';
  if (lat < -10 && lon > 110) return 'Oceania';
  if (lat > 36 && lon < 45) return 'Europe';
  if (lon > 52 || (lat > 30 && lon > 35)) return 'Asia';
  if (lat > 12 && lon > 34) return 'Asia';
  return 'Africa';
};

export const ACH = [
  ['first', 'First Flight', 'Fly to your first destination', (s) => s.flights >= 1],
  ['stamp5', 'Stamp Collector', 'Collect 5 landmark stamps', (s, n) => n.lm >= 5],
  ['stampAll', 'World Wonderer', 'Collect every landmark stamp', (s, n) => n.lm >= n.lmTotal && n.lmTotal > 3],
  ['c5', 'Globetrotter', 'Visit 5 countries', (s, n) => n.c >= 5],
  ['cont', 'Five Continents', 'Visit 5 continents', (s, n) => n.cont >= 5],
  ['facts', 'Curious Mind', 'Read 15 fact signs', (s) => (s.facts || []).length >= 15],
  ['photo', 'Shutterbug', 'Save a postcard photo', (s) => s.photos >= 1],
  ['myst', 'Detective', 'Score 4,000+ in a Mystery Destination', (s) => s.mystBest >= 4000],
  ['share', 'Local Guide', 'Share a place of your own', (s) => (s.mine || []).length >= 1],
  ['first-class', 'First Class', 'Take a first-class flight', (s) => s.bonus >= 1],
  ['streak', 'On a Roll', 'Play 3 days in a row', (s) => s.streak.n >= 3],
];
export const RANKS = [['Bronze', 0, '#c98a4b'], ['Silver', 6, '#9aa6b8'], ['Gold', 14, '#e0a91b'], ['Platinum', 24, '#41b6b0'], ['Diamond', 36, '#7c6cf0']];
