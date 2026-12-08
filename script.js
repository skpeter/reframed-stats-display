// Each message is one plugin Info object. Summary numbers live on players[].

const SUMMARY_FIELDS = [
    'stage_control',
    'neutral_wins',
    'neutral_losses',
    'non_killing_wins',
    'avg_damage_per_opening',
    'top_opener_name',
    'avg_death',
    'earliest_death',
    'latest_death',
    'damage_dealt',
    //'damage_taken',
    //'match_self_destructs',
    //'stocks_taken',
];

// Smash damage floats are already percents (12.34 is 12.34%). Stage control is a
// frame count; its percent is this fighter's share of the pair.
const PERCENT_FIELDS = [
    'damage',
    'avg_damage_per_opening',
    'avg_death',
    'earliest_death',
    'latest_death',
    'damage_dealt',
    'damage_taken',
];

const FIELD_LABELS = {
    stage_control: 'Stage Control',
    neutral_wins: 'Neutral Wins',
    neutral_losses: 'Neutral Losses',
    non_killing_wins: 'Non-Killing Wins',
    avg_damage_per_opening: 'Avg Damage / Opening',
    top_opener_name: 'Top Opener',
    avg_death: 'Avg Death',
    earliest_death: 'Earliest Death',
    latest_death: 'Latest Death',
    damage_dealt: 'Total Damage Dealt',
    damage_taken: 'Damage Taken',
    match_self_destructs: 'Self-Destructs',
    stocks_taken: 'Stocks Taken',
};

function fieldList() {
    return (typeof fields !== 'undefined' && fields.length) ? fields : SUMMARY_FIELDS;
}

function fieldLabel(key) {
    return FIELD_LABELS[key] || key;
}

function percentText(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    return n.toFixed(2) + '%';
}

function stageControlText(player, fighters) {
    const mine = Number(player && player.stage_control) || 0;
    const pair = Array.isArray(fighters) ? fighters : [];
    const total = pair.reduce((sum, fighter) => sum + (Number(fighter && fighter.stage_control) || 0), 0);
    return percentText(total > 0 ? (mine / total) * 100 : 0);
}

function fieldText(player, key, fighters) {
    if (!player || player[key] == null || player[key] === '') return '';
    const value = player[key];
    if (key === 'stage_control') return stageControlText(player, fighters);
    if (typeof value === 'number' && PERCENT_FIELDS.indexOf(key) !== -1) return percentText(value);
    if (typeof value === 'number') {
        return Number.isInteger(value) ? String(value) : value.toFixed(1);
    }
    return String(value);
}

function selectFighters(info, slots) {
    const players = info && Array.isArray(info.players) ? info.players : null;
    if (!players) return { fighters: null, slots: slots || null };

    const active = [];
    for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].is_in_game) active.push(i);
    }

    let next = active.length >= 2 ? active.slice(0, 2) : slots;
    if ((!next || next.length < 2) && info.is_results_screen) {
        const withStats = [];
        for (let i = 0; i < players.length; i++) {
            const player = players[i];
            if (!player) continue;
            if (player.neutral_wins || player.damage_dealt || player.stage_control || player.stocks_taken || player.top_opener_name) {
                withStats.push(i);
            }
        }
        if (withStats.length >= 2) next = withStats.slice(0, 2);
    }
    if (!next || next.length < 2) return { fighters: null, slots: next || null };

    const fighters = next.map((index) => players[index]);
    if (fighters.length < 2 || fighters.some((player) => !player)) {
        return { fighters: null, slots: next };
    }
    return { fighters, slots: next };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { fieldText, fieldLabel, selectFighters, SUMMARY_FIELDS, FIELD_LABELS, PERCENT_FIELDS };
}

if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('copyright').innerText = suffix_text;
        let currentField = 0;
        let fighterSlots = null;
        let hideTimer = null;
        let info = null;

        function showStatus(text) {
            document.getElementsByClassName('box')[0].classList.add('show');
            document.getElementById('player1').textContent = '';
            document.getElementById('stat-name').textContent = text;
            document.getElementById('player2').textContent = '';
        }

        function showField() {
            const selected = selectFighters(info, fighterSlots);
            fighterSlots = selected.slots;
            const names = fieldList();
            document.getElementsByClassName('box')[0].classList.add('show');
            if (!info) {
                showStatus('waiting for plugin');
                return;
            }
            if (!selected.fighters || !names.length) {
                showStatus(info.is_match ? 'no players in this json' : 'not in a match');
                return;
            }
            if (currentField >= names.length) currentField = 0;
            const key = names[currentField];
            document.getElementById('player1').textContent = fieldText(selected.fighters[0], key, selected.fighters);
            document.getElementById('stat-name').textContent = fieldLabel(key);
            document.getElementById('player2').textContent = fieldText(selected.fighters[1], key, selected.fighters);
        }

        function connect() {
            const ws = new WebSocket('ws://' + plugin_host + ':' + plugin_port);
            let reconnecting = false;
            const retry = () => {
                if (reconnecting) return;
                reconnecting = true;
                showStatus('reconnecting');
                setTimeout(connect, 1000);
            };
            ws.addEventListener('open', () => {
                if (!info) showStatus('connected');
            });
            ws.addEventListener('message', (event) => {
                const text = typeof event.data === 'string' ? event.data : null;
                if (text == null) {
                    showStatus('plugin frame was not text');
                    return;
                }
                try {
                    info = JSON.parse(text);
                    showField();
                } catch (error) {
                    console.error('Error parsing JSON:', error);
                    showStatus('bad json');
                }
            });
            ws.addEventListener('error', retry);
            ws.addEventListener('close', retry);
        }

        showStatus('waiting for plugin');
        connect();

        const updateDisplay = () => {
            const names = fieldList();
            if (info && names.length) currentField = (currentField + 1) % names.length;
            const elements = [document.getElementById('player1'), document.getElementById('stat-name'), document.getElementById('player2')];
            elements.forEach((el) => el.classList.add('fade-animation'));

            setTimeout(() => {
                showField();
            }, 1000);

            elements.forEach((el) => {
                el.addEventListener('animationend', () => {
                    el.classList.remove('fade-animation');
                }, { once: true });
            });

            const ended = !!(info && info.is_results_screen);
            if (ended && !hideTimer) {
                hideTimer = setTimeout(() => {
                    document.getElementsByClassName('box')[0].classList.remove('show');
                }, 90000);
            }
            if (!ended && hideTimer) {
                clearTimeout(hideTimer);
                hideTimer = null;
            }
        };

        setInterval(updateDisplay, 10000);
    });
}
