import { VASCO_PARAMS } from '../../lib/ramses/FanParams.js';
import { SCHEMES } from '../../lib/ramses/FanScheme.js';
import FanDevice from '../fan/device.js';

/**
 * A heat recovery unit of Vasco: a ventilation unit of which the brand is
 * known, and with parameters of its own. What only a Vasco does belongs here.
 */
export default class VascoDevice extends FanDevice {
  get brand() {
    return SCHEMES.vasco;
  }

  get params() {
    return VASCO_PARAMS;
  }
}
