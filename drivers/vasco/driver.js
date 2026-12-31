import { SCHEMES } from '../../lib/ramses/FanScheme.js';
import { FanFlowCards } from '../../lib/homey/flows/FanFlowCards.js';
import FanDriver from '../fan/driver.js';

/** Driver for the heat recovery units of Vasco. */
export default class VascoDriver extends FanDriver {
  get nameKey() {
    return 'vasco';
  }

  get brand() {
    return SCHEMES.vasco;
  }

  /**
   * The cards are those of the ventilation unit, whose driver registers what
   * they do; this driver only fires them.
   * @param {import('../../lib/homey/flows/FlowCardSet.js').FlowManager} flow
   * @param {import('../../lib/utils.js').Logger} logger
   */
  createFlowCards(flow, logger) {
    return new FanFlowCards(flow, logger, this.homey.i18n.getLanguage());
  }
}
