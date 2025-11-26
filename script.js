// Auth & Team Management
class AuthManager {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('coach_users')) || [];
        this.currentUser = null;
    }

    register(username, password) {
        if (this.users.find(u => u.username === username)) {
            alert('Gebruikersnaam bestaat al.');
            return false;
        }
        const newUser = {
            id: Date.now(),
            username,
            password, // In a real app, hash this!
            teams: []
        };
        this.users.push(newUser);
        this.saveUsers();
        alert('Account aangemaakt! Je kunt nu inloggen.');
        return true;
    }

    login(username, password) {
        const user = this.users.find(u => u.username === username && u.password === password);
        if (user) {
            this.currentUser = user;
            return true;
        }
        alert('Ongeldige inloggegevens.');
        return false;
    }

    logout() {
        this.currentUser = null;
    }

    saveUsers() {
        localStorage.setItem('coach_users', JSON.stringify(this.users));
    }

    getCurrentUser() {
        return this.currentUser;
    }

    addTeam(teamName) {
        if (!this.currentUser) return;
        const newTeam = {
            id: Date.now(),
            name: teamName,
            players: [],
            matches: []
        };
        this.currentUser.teams.push(newTeam);
        this.saveUsers();
        return newTeam;
    }

    updateTeamData(teamId, players, matches) {
        if (!this.currentUser) return;
        const team = this.currentUser.teams.find(t => t.id === teamId);
        if (team) {
            team.players = players;
            team.matches = matches;
            this.saveUsers();
        }
    }
}

class CoachApp {
    constructor() {
        this.auth = new AuthManager();
        this.currentTeam = null;

        // App State
        this.players = [];
        this.savedMatches = [];
        this.currentSchedule = null;
        this.swapSelection = null;

        // Modal State
        this.confirmCallback = null;

        this.initAuthListeners();
        this.initAppListeners();

        // Check if we need to migrate old data to a "Demo User"
        this.checkMigration();
    }

    checkMigration() {
        const oldPlayers = localStorage.getItem('coach_players');
        if (oldPlayers && this.auth.users.length === 0) {
            // Auto-create a demo user with the old data
            this.auth.register('demo', 'demo');
            this.auth.login('demo', 'demo');
            const team = this.auth.addTeam('Mijn Eerste Team');
            team.players = JSON.parse(oldPlayers);
            team.matches = JSON.parse(localStorage.getItem('coach_matches')) || [];
            this.auth.saveUsers();

            // Clear old keys to avoid confusion
            localStorage.removeItem('coach_players');
            localStorage.removeItem('coach_matches');

            alert('Je oude data is gemigreerd naar gebruiker "demo" met wachtwoord "demo".');
        }
    }

    initAuthListeners() {
        // Login View
        document.getElementById('login-btn').addEventListener('click', () => {
            const user = document.getElementById('login-username').value;
            const pass = document.getElementById('login-password').value;
            if (this.auth.login(user, pass)) {
                this.showTeamSelection();
            }
        });

        document.getElementById('show-register-btn').addEventListener('click', () => {
            document.getElementById('login-view').classList.add('hidden');
            document.getElementById('register-view').classList.remove('hidden');
        });

        // Register View
        document.getElementById('register-btn').addEventListener('click', () => {
            const user = document.getElementById('reg-username').value;
            const pass = document.getElementById('reg-password').value;
            if (user && pass) {
                if (this.auth.register(user, pass)) {
                    document.getElementById('register-view').classList.add('hidden');
                    document.getElementById('login-view').classList.remove('hidden');
                }
            } else {
                alert('Vul alle velden in.');
            }
        });

        document.getElementById('show-login-btn').addEventListener('click', () => {
            document.getElementById('register-view').classList.add('hidden');
            document.getElementById('login-view').classList.remove('hidden');
        });

        // Team Selection View
        document.getElementById('create-team-btn').addEventListener('click', () => {
            const name = document.getElementById('new-team-name').value;
            if (name) {
                this.auth.addTeam(name);
                this.renderTeamList();
                document.getElementById('new-team-name').value = '';
            }
        });

        document.getElementById('logout-btn').addEventListener('click', () => {
            this.auth.logout();
            this.showLogin();
        });

        // App Header
        document.getElementById('back-to-teams-btn').addEventListener('click', () => {
            this.saveData(); // Save before leaving
            this.currentTeam = null;
            this.showTeamSelection();
        });
    }

    initAppListeners() {
        // Main Actions
        document.getElementById('add-player-btn').addEventListener('click', () => this.addPlayer());
        document.getElementById('generate-btn').addEventListener('click', () => this.generateSchedule());

        // Modal handlers
        document.getElementById('cancel-edit-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('save-edit-btn').addEventListener('click', () => this.savePlayerEdit());

        // Custom Confirm Modal Handlers
        document.getElementById('confirm-cancel-btn').addEventListener('click', () => this.closeConfirmModal());
        document.getElementById('confirm-ok-btn').addEventListener('click', () => {
            if (this.confirmCallback) this.confirmCallback();
            this.closeConfirmModal();
        });

        // Settings / Data handlers
        document.getElementById('reset-history-btn').addEventListener('click', () => this.resetHistory());
        document.getElementById('clear-all-data-btn').addEventListener('click', () => this.clearAllData());
        document.getElementById('export-data-btn').addEventListener('click', () => this.exportData());
        document.getElementById('import-data-btn').addEventListener('click', () => document.getElementById('import-file').click());
        document.getElementById('import-file').addEventListener('change', (e) => this.importData(e));
        document.getElementById('save-match-btn').addEventListener('click', () => this.saveMatch());

        // Navigation Tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target));
        });
    }

    // Custom Modal Logic
    showConfirmModal(message, callback) {
        document.getElementById('confirm-message').textContent = message;
        this.confirmCallback = callback;
        document.getElementById('confirm-modal').classList.remove('hidden');
    }

    closeConfirmModal() {
        document.getElementById('confirm-modal').classList.add('hidden');
        this.confirmCallback = null;
    }

    showLogin() {
        document.getElementById('auth-container').classList.remove('hidden');
        document.getElementById('app-container').classList.add('hidden');
        document.getElementById('login-view').classList.remove('hidden');
        document.getElementById('register-view').classList.add('hidden');
        document.getElementById('team-select-view').classList.add('hidden');
    }

    showTeamSelection() {
        document.getElementById('auth-container').classList.remove('hidden');
        document.getElementById('app-container').classList.add('hidden');
        document.getElementById('login-view').classList.add('hidden');
        document.getElementById('register-view').classList.add('hidden');
        document.getElementById('team-select-view').classList.remove('hidden');
        this.renderTeamList();
    }

    renderTeamList() {
        const list = document.getElementById('team-list-container');
        list.innerHTML = '';
        const user = this.auth.getCurrentUser();

        if (user.teams.length === 0) {
            list.innerHTML = '<p style="text-align:center; color:var(--text-light);">Je hebt nog geen teams. Maak er een aan!</p>';
            return;
        }

        user.teams.forEach(team => {
            const div = document.createElement('div');
            div.className = 'team-item';
            div.innerHTML = `
                <div>
                    <div class="team-name">${team.name}</div>
                    <div class="team-meta">${team.players.length} spelers, ${team.matches.length} wedstrijden</div>
                </div>
                <button class="btn-secondary">Selecteer</button>
            `;
            div.addEventListener('click', () => this.loadTeam(team));
            list.appendChild(div);
        });
    }

    loadTeam(team) {
        this.currentTeam = team;
        this.players = team.players || [];
        this.savedMatches = team.matches || [];

        document.getElementById('team-title').textContent = team.name;
        document.getElementById('current-user-display').textContent = `Coach: ${this.auth.getCurrentUser().username}`;

        document.getElementById('auth-container').classList.add('hidden');
        document.getElementById('app-container').classList.remove('hidden');

        // Reset view to first tab
        this.switchTab(document.querySelector('[data-target="setup-view"]'));

        this.renderPlayerList();
        this.renderMatchHistory();
        this.updateStats();
        this.updateKeeperDropdown();
    }

    saveData() {
        if (this.currentTeam) {
            this.auth.updateTeamData(this.currentTeam.id, this.players, this.savedMatches);
        }
    }

    switchTab(clickedTab) {
        if (!clickedTab) return;
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        clickedTab.classList.add('active');

        const targetId = clickedTab.dataset.target;
        document.querySelectorAll('.view-section').forEach(section => {
            if (section.closest('#app-container')) {
                section.classList.add('hidden');
                section.classList.remove('active');
            }
        });

        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.classList.remove('hidden');
            targetSection.classList.add('active');
        }

        if (targetId === 'stats-view') {
            this.updateStats();
        }

        if (targetId === 'setup-view') {
            this.updateKeeperDropdown();
        }
    }

    addPlayer() {
        const nameInput = document.getElementById('player-name');
        const name = nameInput.value.trim();
        if (!name) return;

        const positions = Array.from(document.querySelectorAll('.position-selector input:checked'))
            .map(cb => cb.value);

        const isKeeper = positions.includes('Keeper');

        this.players.push({
            id: Date.now(),
            name,
            positions,
            active: true,
            isKeeper,
            historyMinutes: 0,
            hasPenalty: false
        });

        this.saveData();
        nameInput.value = '';
        document.querySelectorAll('.position-selector input').forEach(cb => cb.checked = false);
        this.renderPlayerList();
        this.updateKeeperDropdown();
        alert('Speler toegevoegd!');
    }

    togglePlayerStatus(id) {
        const player = this.players.find(p => p.id === id);
        if (player) {
            player.active = !player.active;
            this.saveData();
            this.renderPlayerList();
            this.updateKeeperDropdown();
        }
    }

    togglePenalty(id) {
        const player = this.players.find(p => p.id === id);
        if (player) {
            player.hasPenalty = !player.hasPenalty;
            this.saveData();
            this.renderPlayerList();
        }
    }

    openEditModal(id) {
        const player = this.players.find(p => p.id === id);
        if (!player) return;

        document.getElementById('edit-id').value = player.id;
        document.getElementById('edit-name').value = player.name;
        document.getElementById('edit-history').value = player.historyMinutes;

        const checkboxes = document.querySelectorAll('#edit-positions input');
        checkboxes.forEach(cb => {
            cb.checked = player.positions.includes(cb.value);
        });

        document.getElementById('edit-modal').classList.remove('hidden');
    }

    closeModal() {
        document.getElementById('edit-modal').classList.add('hidden');
    }

    savePlayerEdit() {
        const id = parseFloat(document.getElementById('edit-id').value);
        const player = this.players.find(p => p.id === id);

        if (player) {
            player.name = document.getElementById('edit-name').value;
            player.historyMinutes = parseInt(document.getElementById('edit-history').value) || 0;

            const positions = Array.from(document.querySelectorAll('#edit-positions input:checked'))
                .map(cb => cb.value);

            player.positions = positions;
            player.isKeeper = positions.includes('Keeper');

            this.saveData();
            this.renderPlayerList();
            this.updateKeeperDropdown();
            this.closeModal();
        }
    }

    resetHistory() {
        this.showConfirmModal('Weet je zeker dat je alle historische minuten wilt wissen?', () => {
            this.players.forEach(p => p.historyMinutes = 0);
            this.saveData();
            this.renderPlayerList();
            alert('Historie gewist.');
        });
    }

    removePlayer(id) {
        this.showConfirmModal('Speler verwijderen?', () => {
            this.players = this.players.filter(p => p.id !== id);
            this.saveData();
            this.renderPlayerList();
            this.updateKeeperDropdown();
        });
    }

    renderPlayerList() {
        const list = document.getElementById('player-list');
        list.innerHTML = '';

        this.players.forEach(player => {
            const div = document.createElement('div');
            div.className = `player-item ${!player.active ? 'inactive' : ''} ${player.hasPenalty ? 'penalty' : ''}`;

            div.innerHTML = `
                <div class="player-info">
                    <span class="player-name">${player.name} ${player.isKeeper ? '🧤' : ''}</span>
                    <div class="player-meta">
                        <span class="player-pos">${player.positions.join(', ')}</span>
                        <span class="meta-tag">Hist: ${player.historyMinutes}m</span>
                        ${player.hasPenalty ? '<span class="meta-tag penalty-tag">Straf</span>' : ''}
                    </div>
                </div>
                <div class="actions">
                    <button class="icon-btn ${player.active ? 'active' : ''}" onclick="app.togglePlayerStatus(${player.id})" title="${player.active ? 'Aanwezig' : 'Afwezig'}">
                        ${player.active ? '✅' : '❌'}
                    </button>
                    <button class="icon-btn penalty-btn ${player.hasPenalty ? 'active' : ''}" onclick="app.togglePenalty(${player.id})" title="Straf (Te laat/Gemist)">
                        ⚠️
                    </button>
                    <button class="icon-btn" onclick="app.openEditModal(${player.id})" title="Bewerken">
                        ✏️
                    </button>
                </div>
            `;
            list.appendChild(div);
        });

        this.renderSettingsPlayerList();
    }

    renderSettingsPlayerList() {
        const list = document.getElementById('settings-player-list');
        if (!list) return;
        list.innerHTML = '';

        this.players.forEach(player => {
            const div = document.createElement('div');
            div.className = 'player-item';
            div.style.background = '#fff';

            div.innerHTML = `
                <div class="player-info">
                    <span class="player-name">${player.name}</span>
                    <span class="player-pos" style="font-size: 0.8rem; color: var(--text-light);">${player.positions.join(', ')}</span>
                </div>
                <div class="actions">
                    <button class="icon-btn" onclick="app.removePlayer(${player.id})" title="Verwijderen" style="color: #ef4444; border-color: #fecaca;">
                        🗑️
                    </button>
                </div>
            `;
            list.appendChild(div);
        });
    }

    updateKeeperDropdown() {
        const select = document.getElementById('keeper-select');
        if (!select) return;

        const currentVal = select.value;
        select.innerHTML = '<option value="">-- Kies een keeper --</option>';

        // Filter active players who have 'Keeper' position
        const keepers = this.players.filter(p => p.active && p.positions.includes('Keeper'));

        keepers.forEach(k => {
            const option = document.createElement('option');
            option.value = k.id;
            option.textContent = k.name;
            select.appendChild(option);
        });

        if (currentVal && keepers.find(k => k.id == currentVal)) {
            select.value = currentVal;
        }
    }

    generateSchedule() {
        const duration = parseInt(document.getElementById('match-duration').value);
        const interval = parseFloat(document.getElementById('sub-interval').value);
        const fieldPlayersCount = parseInt(document.getElementById('field-players').value);
        const penaltyMinutes = parseInt(document.getElementById('penalty-minutes').value) || 0;

        const formationStr = document.getElementById('formation').value || "2-1-2";
        const formationParts = formationStr.split('-').map(n => parseInt(n));

        // Get Selected Keeper
        const keeperSelect = document.getElementById('keeper-select');
        const selectedKeeperId = keeperSelect.value ? parseFloat(keeperSelect.value) : null;

        let targetRoles = [];
        if (formationParts.length === 3) {
            targetRoles = [
                { role: 'Verdediger', count: formationParts[0] },
                { role: 'Middenvelder', count: formationParts[1] },
                { role: 'Aanvaller', count: formationParts[2] }
            ];
        } else if (formationParts.length === 2) {
            targetRoles = [
                { role: 'Verdediger', count: formationParts[0] },
                { role: 'Aanvaller', count: formationParts[1] }
            ];
        } else {
            targetRoles = [{ role: 'Veldspeler', count: fieldPlayersCount }];
        }

        const activePlayers = this.players.filter(p => p.active);

        // Determine Keeper
        let keeper = null;
        if (selectedKeeperId) {
            keeper = activePlayers.find(p => p.id === selectedKeeperId);
        } else {
            // Fallback: Pick first available keeper if none selected (or warn)
            keeper = activePlayers.find(p => p.isKeeper);
        }

        let fieldPlayers = activePlayers.filter(p => p !== keeper);

        if (!keeper) {
            alert("Let op: Geen keeper geselecteerd!");
        }

        fieldPlayers.sort((a, b) => {
            const scoreA = a.historyMinutes + (a.hasPenalty ? penaltyMinutes : 0);
            const scoreB = b.historyMinutes + (b.hasPenalty ? penaltyMinutes : 0);
            return scoreA - scoreB;
        });

        const numPeriods = Math.ceil(duration / interval);
        const schedule = [];

        const currentMatchMinutes = {};
        fieldPlayers.forEach(p => currentMatchMinutes[p.id] = 0);

        for (let i = 0; i < numPeriods; i++) {
            const finalLineupForPeriod = [];
            if (keeper) finalLineupForPeriod.push({ ...keeper, assignedRole: 'Keeper' });

            const pickedPlayerIds = new Set();
            if (keeper) pickedPlayerIds.add(keeper.id);

            targetRoles.forEach(roleReq => {
                for (let c = 0; c < roleReq.count; c++) {
                    const candidates = fieldPlayers.filter(p =>
                        p.positions.includes(roleReq.role) && !pickedPlayerIds.has(p.id)
                    );

                    candidates.sort((a, b) => {
                        const scoreA = a.historyMinutes + (a.hasPenalty ? penaltyMinutes : 0) + currentMatchMinutes[a.id];
                        const scoreB = b.historyMinutes + (b.hasPenalty ? penaltyMinutes : 0) + currentMatchMinutes[b.id];
                        return scoreA - scoreB;
                    });

                    if (candidates.length > 0) {
                        const best = candidates[0];
                        finalLineupForPeriod.push({ ...best, assignedRole: roleReq.role });
                        pickedPlayerIds.add(best.id);
                        currentMatchMinutes[best.id] += interval;
                    } else {
                        finalLineupForPeriod.push({
                            id: `empty-${roleReq.role}-${c}-${i}`,
                            name: '---',
                            assignedRole: roleReq.role,
                            isPlaceholder: true
                        });
                    }
                }
            });

            const subs = fieldPlayers.filter(p => !pickedPlayerIds.has(p.id));

            schedule.push({
                period: i + 1,
                timeStart: i * interval,
                timeEnd: (i + 1) * interval,
                lineup: finalLineupForPeriod,
                subs: subs
            });
        }

        this.currentSchedule = schedule;
        this.renderSchedule();
    }

    renderSchedule() {
        const output = document.getElementById('schedule-output');
        output.innerHTML = '';

        this.currentSchedule.forEach((period, pIndex) => {
            const div = document.createElement('div');
            div.className = 'schedule-block';

            const keeper = period.lineup.find(p => p.assignedRole === 'Keeper');
            const field = period.lineup.filter(p => p.assignedRole !== 'Keeper');
            const subs = period.subs;

            const keeperHtml = keeper ?
                `<span class="player-chip keeper" onclick="app.handleSwapClick(${pIndex}, '${keeper.id}')">🧤 ${keeper.name}</span>` : '';

            const fieldHtml = field.map(p => {
                const roleCode = p.assignedRole ? p.assignedRole.charAt(0) : '?';
                return `<span class="player-chip ${this.isPlayerSelected(pIndex, p.id) ? 'selected' : ''}" 
                       onclick="app.handleSwapClick(${pIndex}, ${p.id})">
                       ${p.name} <small>(${roleCode})</small>
                       </span>`;
            }).join('');

            const subsHtml = subs.map(p =>
                `<span class="player-chip sub ${this.isPlayerSelected(pIndex, p.id) ? 'selected' : ''}" 
                       onclick="app.handleSwapClick(${pIndex}, ${p.id})">${p.name}</span>`
            ).join('');

            div.innerHTML = `
                <div class="schedule-time">Deel ${period.period}: ${period.timeStart} - ${period.timeEnd} min</div>
                <div class="schedule-lineup">
                    ${keeperHtml}
                    ${fieldHtml}
                    ${subsHtml}
                </div>
            `;
            output.appendChild(div);
        });

        document.getElementById('results').classList.remove('hidden');
        if (!this.swapSelection) {
            document.getElementById('results').scrollIntoView({ behavior: 'smooth' });
        }
    }

    isPlayerSelected(pIndex, pId) {
        return this.swapSelection &&
            this.swapSelection.periodIndex === pIndex &&
            this.swapSelection.playerObj.id === pId;
    }

    handleSwapClick(periodIndex, playerId) {
        const period = this.currentSchedule[periodIndex];
        const allPlayers = [...period.lineup, ...period.subs];
        const playerObj = allPlayers.find(p => p.id == playerId);

        if (!playerObj) return;

        if (!this.swapSelection) {
            this.swapSelection = { periodIndex, playerIndex: null, playerObj };
            this.renderSchedule();
        } else {
            if (this.swapSelection.periodIndex !== periodIndex) {
                alert("Je kunt alleen wisselen binnen hetzelfde tijdsblok.");
                this.swapSelection = null;
                this.renderSchedule();
                return;
            }

            if (this.swapSelection.playerObj.id === playerObj.id) {
                this.swapSelection = null;
                this.renderSchedule();
                return;
            }

            this.executeSwap(periodIndex, this.swapSelection.playerObj, playerObj);
            this.swapSelection = null;
            this.renderSchedule();
        }
    }

    executeSwap(periodIndex, p1, p2) {
        const period = this.currentSchedule[periodIndex];

        const inLineup1Idx = period.lineup.findIndex(p => p.id === p1.id);
        const inSubs1Idx = period.subs.findIndex(p => p.id === p1.id);

        const inLineup2Idx = period.lineup.findIndex(p => p.id === p2.id);
        const inSubs2Idx = period.subs.findIndex(p => p.id === p2.id);

        let role1 = p1.assignedRole;
        let role2 = p2.assignedRole;

        if (inLineup1Idx !== -1 && inLineup2Idx !== -1) {
            period.lineup[inLineup1Idx] = { ...p2, assignedRole: role1 };
            period.lineup[inLineup2Idx] = { ...p1, assignedRole: role2 };
        } else if (inLineup1Idx !== -1 && inSubs2Idx !== -1) {
            period.lineup[inLineup1Idx] = { ...p2, assignedRole: role1 };
            period.subs.splice(inSubs2Idx, 1);
            period.subs.push(p1);
            delete p1.assignedRole;
        } else if (inSubs1Idx !== -1 && inLineup2Idx !== -1) {
            period.lineup[inLineup2Idx] = { ...p1, assignedRole: role2 };
            period.subs.splice(inSubs1Idx, 1);
            period.subs.push(p2);
            delete p2.assignedRole;
        } else if (inSubs1Idx !== -1 && inSubs2Idx !== -1) {
            period.subs[inSubs1Idx] = p2;
            period.subs[inSubs2Idx] = p1;
        }
    }

    saveMatch() {
        if (!this.currentSchedule) return;

        const name = document.getElementById('match-name').value || `Wedstrijd ${new Date().toLocaleDateString()}`;
        const interval = parseFloat(document.getElementById('sub-interval').value);

        const matchStats = {};
        this.currentSchedule.forEach(period => {
            period.lineup.forEach(p => {
                if (!matchStats[p.id]) matchStats[p.id] = 0;
                matchStats[p.id] += interval;
            });
        });

        const matchData = {
            id: Date.now(),
            name: name,
            date: new Date().toISOString(),
            stats: matchStats
        };

        this.savedMatches.push(matchData);

        this.players.forEach(p => {
            if (matchStats[p.id]) {
                p.historyMinutes += matchStats[p.id];
            }
        });

        this.saveData();

        alert('Wedstrijd opgeslagen en historie bijgewerkt!');
        this.renderMatchHistory();
        this.updateStats();
    }

    updateStats() {
        const tbody = document.querySelector('#stats-table tbody');
        tbody.innerHTML = '';

        let totalTeamMinutes = 0;
        const totalMatches = this.savedMatches.length;

        document.getElementById('total-matches-count').textContent = totalMatches;

        this.players.forEach(p => {
            totalTeamMinutes += p.historyMinutes;

            let lastMatchMin = 0;
            if (this.savedMatches.length > 0) {
                const lastMatch = this.savedMatches[this.savedMatches.length - 1];
                lastMatchMin = lastMatch.stats[p.id] || 0;
            }

            const avg = totalMatches > 0 ? Math.round(p.historyMinutes / totalMatches) : 0;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${p.name}</td>
                <td><strong>${p.historyMinutes}</strong></td>
                <td>${avg}</td>
                <td>${lastMatchMin}</td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('total-team-minutes').textContent = totalTeamMinutes;
    }

    renderMatchHistory() {
        const list = document.getElementById('match-history-list');
        const header = list.querySelector('h3');
        list.innerHTML = '';
        list.appendChild(header);

        [...this.savedMatches].reverse().forEach(match => {
            const div = document.createElement('div');
            div.className = 'history-item';
            const date = new Date(match.date).toLocaleDateString();
            div.innerHTML = `
                <span><strong>${match.name}</strong> (${date})</span>
                <button class="btn-text danger" onclick="app.deleteMatch(${match.id})">Verwijder</button>
            `;
            list.appendChild(div);
        });
    }

    deleteMatch(id) {
        this.showConfirmModal('Wedstrijd verwijderen? De historie wordt NIET automatisch teruggedraaid.', () => {
            this.savedMatches = this.savedMatches.filter(m => m.id !== id);
            this.saveData();
            this.renderMatchHistory();
            this.updateStats();
        });
    }

    clearAllData() {
        this.showConfirmModal('LET OP: Dit wist ALLES van DIT TEAM. Weet je het zeker?', () => {
            this.players = [];
            this.savedMatches = [];
            this.saveData();
            location.reload();
        });
    }

    exportData() {
        const data = {
            players: this.players,
            matches: this.savedMatches
        };
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "coach_backup.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.players && data.matches) {
                    this.players = data.players;
                    this.savedMatches = data.matches;
                    this.saveData();
                    alert("Backup succesvol teruggezet!");
                    location.reload();
                } else {
                    alert("Ongeldig bestand.");
                }
            } catch (err) {
                alert("Fout bij lezen bestand.");
            }
        };
        reader.readAsText(file);
    }
}

const app = new CoachApp();
window.app = app;
