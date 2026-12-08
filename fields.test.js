const assert = require('assert');
const { fieldText, fieldLabel, selectFighters, SUMMARY_FIELDS } = require('./script');

const live = {
    is_match: true,
    is_results_screen: false,
    players: [
        { is_in_game: false },
        { is_in_game: true, stage_control: 30, neutral_wins: 4, damage_dealt: 80.2, stocks_taken: 2, top_opener_name: 'Forward Air' },
        { is_in_game: true, stage_control: 70, neutral_wins: 1, damage_dealt: 20, stocks_taken: 0, top_opener_name: '' },
    ],
};

const first = selectFighters(live, null);
assert.deepStrictEqual(first.slots, [1, 2]);
assert.strictEqual(fieldText(first.fighters[0], 'stage_control', first.fighters), '30.00%');
assert.strictEqual(fieldText(first.fighters[1], 'stage_control', first.fighters), '70.00%');
assert.strictEqual(fieldText(first.fighters[0], 'damage_dealt', first.fighters), '80.20%');
assert.strictEqual(fieldText(first.fighters[0], 'neutral_wins', first.fighters), '4');
const frames = [{ stage_control: 4521 }, { stage_control: 5479 }];
assert.strictEqual(fieldText(frames[0], 'stage_control', frames), '45.21%');
assert.strictEqual(fieldText(frames[1], 'stage_control', frames), '54.79%');
assert.strictEqual(fieldText({ avg_death: 87.5 }, 'avg_death'), '87.50%');
assert.strictEqual(fieldText({ latest_death: 150.25 }, 'latest_death'), '150.25%');
assert.strictEqual(fieldText({ avg_damage_per_opening: 12.3 }, 'avg_damage_per_opening'), '12.30%');
assert.strictEqual(fieldText({ damage_taken: 0 }, 'damage_taken'), '0.00%');
assert.strictEqual(fieldText(first.fighters[0], 'top_opener_name'), 'Forward Air');
assert.strictEqual(fieldText(first.fighters[1], 'top_opener_name'), '');

const results = {
    is_match: false,
    is_results_screen: true,
    players: live.players.map((entry) => Object.assign({}, entry, { is_in_game: false })),
};
const second = selectFighters(results, first.slots);
assert.deepStrictEqual(second.slots, [1, 2]);
assert.strictEqual(fieldText(second.fighters[0], 'neutral_wins'), '4');

assert.strictEqual(fieldLabel('stage_control'), 'Stage Control');
assert.strictEqual(fieldLabel('neutral_wins'), 'Neutral Wins');
assert.strictEqual(fieldLabel('damage_dealt'), 'Total Damage Dealt');
assert.strictEqual(fieldLabel('top_opener_name'), 'Top Opener');
for (const key of SUMMARY_FIELDS) {
    assert.notStrictEqual(fieldLabel(key), key);
}

console.log('fields: ok');
