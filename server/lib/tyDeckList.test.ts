import { describe, it, expect } from 'vitest';
import { tyDeckListSubscriber, TY_DECK_LIST_ENV, type TyDeckPurchase } from './tyDeck';

const base = (over: Partial<TyDeckPurchase> = {}): TyDeckPurchase =>
  ({
    row: { email: 'sarah@example.com', firstName: 'Sarah' } as any,
    paymentIntentId: 'pi_1',
    amountCents: 999,
    currency: 'usd',
    ship: 'fe',
    address: null,
    shipTo: {
      shipping_name: 'Sarah Doe',
      shipping_line1: '1 Main St',
      shipping_line2: '',
      shipping_city: 'Austin',
      shipping_state: 'TX',
      shipping_postal: '73301',
      shipping_country: 'US',
    },
    ...over,
  }) as TyDeckPurchase;

describe('TY Deck AWeber list', () => {
  it('reads its list id from AWEBER_TY_DECK_LIST_ID', () => {
    expect(TY_DECK_LIST_ENV).toBe('AWEBER_TY_DECK_LIST_ID');
  });

  it('is skipped when the list id is unset, blank or not a number', () => {
    expect(tyDeckListSubscriber(base(), undefined)).toBeNull();
    expect(tyDeckListSubscriber(base(), '')).toBeNull();
    expect(tyDeckListSubscriber(base(), '  ')).toBeNull();
    expect(tyDeckListSubscriber(base(), 'abc')).toBeNull();
  });

  it('is skipped when the order has no email', () => {
    expect(tyDeckListSubscriber(base({ row: { email: null, firstName: 'S' } as any }), '7000001')).toBeNull();
  });

  it('adds her with ty-deck + where it ships, and only the non-empty address fields', () => {
    const s = tyDeckListSubscriber(base(), ' 7000001 ')!;
    expect(s).toEqual({
      email: 'sarah@example.com',
      name: 'Sarah',
      listId: '7000001',
      tags: ['ty-deck', 'ty-deck-ships-fe'],
      customFields: {
        shipping_name: 'Sarah Doe',
        shipping_line1: '1 Main St',
        shipping_city: 'Austin',
        shipping_state: 'TX',
        shipping_postal: '73301',
        shipping_country: 'US',
      },
    });
  });

  it('tags the box it ships in for stone and bracelet buyers', () => {
    expect(tyDeckListSubscriber(base({ ship: 'u1' }), '7000001')!.tags).toEqual(['ty-deck', 'ty-deck-ships-u1']);
    expect(tyDeckListSubscriber(base({ ship: 'u2' }), '7000001')!.tags).toEqual(['ty-deck', 'ty-deck-ships-u2']);
  });
});
