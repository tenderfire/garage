// Metadata of original, diverse, mechanically articulated transport.
import {specialVehicles} from './vehicles-special.js';
import {fantasyVehicles} from './fantasy-vehicles.js';
import {diverseVehicles} from './vehicles-diverse.js';
import {futureVehicles} from './future-vehicles.js';
import {futureSpecialVehicles} from './future-special-vehicles.js';
import {futureCivilVehicles} from './future-civil-vehicles.js';
export const expansionVehicles=Object.freeze({...specialVehicles,...fantasyVehicles,...diverseVehicles,...futureVehicles,...futureSpecialVehicles,...futureCivilVehicles});
