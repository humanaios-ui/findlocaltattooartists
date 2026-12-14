import type { DataRepository } from './types';
import type { ProtectedMarketplace } from '../../staging/s1-e3/request-boundary';
import { getRepository } from './repository';
export async function marketplaceFor(locals:App.Locals,accessToken?:string|null):Promise<Pick<DataRepository,'search'|'cityListings'|'publicProfile'|'createBooking'>>{
 return locals.protectedMarketplace??getRepository(accessToken);
}
export function protectedMarketplace(locals:App.Locals):ProtectedMarketplace|undefined{return locals.protectedMarketplace}
