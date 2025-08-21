(() => {
    'use strict';

    // =========================
    // Elementos do DOM
    // =========================
    const getEl = id => document.getElementById(id);

    const elements = {
        currentYear: getEl('currentYear'),
        amountInput: getEl('amount'),
        fromCurrencySelect: getEl('fromCurrency'),
        toCurrencySelect: getEl('toCurrency'),
        resultInput: getEl('result'),
        convertButton: getEl('convert'),
        swapButton: getEl('swapCurrencies'),
        refreshButton: getEl('refreshRates'),
        lastUpdateSpan: getEl('lastUpdate'),
        ratesTable: getEl('ratesTable'),
        exchangePlacesDiv: getEl('exchangePlaces'),
        exchangeSearch: getEl('exchangeSearch'),
        useLocationButton: getEl('useLocation'),
        locationStatus: getEl('locationStatus'),
        historyTable: getEl('historyTable').querySelector('tbody'),
        clearHistoryButton: getEl('clearHistory'),
        showHistoryButton: getEl('showHistory'),
        showChartsButton: getEl('showCharts'),
        findNearbyButton: getEl('findNearby'),
        historyCard: getEl('historyCard'),
        chartsCard: getEl('chartsCard'),
        chartCurrencySelect: getEl('chartCurrency'),
        chartDaysSelect: getEl('chartDays'),
        fromSymbol: getEl('fromSymbol'),
        toSymbol: getEl('toSymbol')
    };

    // =========================
    // Variáveis globais
    // =========================
    let exchangeRates = {};
    let lastUpdate = null;
    let currencyChart = null;
    let userLocation = null;
    let conversionHistory = JSON.parse(localStorage.getItem('conversionHistory')) || [];

    // =========================
    // Dados de moedas
    // =========================
    const currencies = [
        { code: 'BRL', name: 'Real Brasileiro', symbol: 'R$', type: 'fiat' },
        { code: 'USD', name: 'Dólar Americano', symbol: '$', type: 'fiat' },
        { code: 'EUR', name: 'Euro', symbol: '€', type: 'fiat' },
        { code: 'GBP', name: 'Libra Esterlina', symbol: '£', type: 'fiat' },
        { code: 'JPY', name: 'Iene Japonês', symbol: '¥', type: 'fiat' },
        { code: 'AUD', name: 'Dólar Australiano', symbol: 'A$', type: 'fiat' },
        { code: 'CAD', name: 'Dólar Canadense', symbol: 'C$', type: 'fiat' },
        { code: 'CHF', name: 'Franco Suíço', symbol: 'CHF', type: 'fiat' },
        { code: 'CNY', name: 'Yuan Chinês', symbol: '¥', type: 'fiat' },
        { code: 'ARS', name: 'Peso Argentino', symbol: '$', type: 'fiat' },
        { code: 'CLP', name: 'Peso Chileno', symbol: '$', type: 'fiat' },
        { code: 'MXN', name: 'Peso Mexicano', symbol: '$', type: 'fiat' },
        { code: 'NZD', name: 'Dólar Neozelandês', symbol: 'NZ$', type: 'fiat' },
        { code: 'SEK', name: 'Coroa Sueca', symbol: 'kr', type: 'fiat' },
        { code: 'NOK', name: 'Coroa Norueguesa', symbol: 'kr', type: 'fiat' },
        { code: 'DKK', name: 'Coroa Dinamarquesa', symbol: 'kr', type: 'fiat' },
        { code: 'ZAR', name: 'Rand Sul-Africano', symbol: 'R', type: 'fiat' },
        { code: 'RUB', name: 'Rublo Russo', symbol: '₽', type: 'fiat' },
        { code: 'INR', name: 'Rúpia Indiana', symbol: '₹', type: 'fiat' },
        { code: 'TRY', name: 'Lira Turca', symbol: '₺', type: 'fiat' },
        { code: 'HKD', name: 'Dólar de Hong Kong', symbol: 'HK$', type: 'fiat' },
        { code: 'SGD', name: 'Dólar de Singapura', symbol: 'S$', type: 'fiat' },
        { code: 'THB', name: 'Baht Tailandês', symbol: '฿', type: 'fiat' },
        { code: 'IDR', name: 'Rupia Indonésia', symbol: 'Rp', type: 'fiat' },
        { code: 'KRW', name: 'Won Sul-Coreano', symbol: '₩', type: 'fiat' },
        { code: 'AED', name: 'Dirham dos Emirados', symbol: 'د.إ', type: 'fiat' },
        { code: 'SAR', name: 'Riyal Saudita', symbol: '﷼', type: 'fiat' },
        { code: 'PLN', name: 'Zloty Polonês', symbol: 'zł', type: 'fiat' },
        { code: 'HUF', name: 'Forint Húngaro', symbol: 'Ft', type: 'fiat' },
        { code: 'CZK', name: 'Coroa Tcheca', symbol: 'Kč', type: 'fiat' },
        // Criptomoedas
        { code: 'BTC', name: 'Bitcoin', symbol: '₿', type: 'crypto' },
        { code: 'ETH', name: 'Ethereum', symbol: 'Ξ', type: 'crypto' },
        { code: 'LTC', name: 'Litecoin', symbol: 'Ł', type: 'crypto' },
        { code: 'XRP', name: 'Ripple', symbol: 'XRP', type: 'crypto' },
        { code: 'USDT', name: 'Tether', symbol: '₮', type: 'crypto' }
    ];

    // =========================
    // Utilitários
    // =========================
    const formatCurrency = (value, code, type) => {
        if (type === 'crypto') {
            return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 6, maximumFractionDigits: 8 })} ${code}`;
        }
        return value.toLocaleString('pt-BR', { style: 'currency', currency: code, minimumFractionDigits: 2, maximumFractionDigits: 4 });
    };

    const showAlert = (msg, type = 'danger') => {
        elements.exchangePlacesDiv.innerHTML = `<div class="alert alert-${type}">${msg}</div>`;
    };

    // =========================
    // Inicialização
    // =========================
    const init = () => {
        elements.currentYear.textContent = new Date().getFullYear();
        populateCurrencySelects();
        fetchExchangeRates();
        loadConversionHistory();
        setupEventListeners();
        loadExchangePlaces();
    };

    // =========================
    // População de selects
    // =========================
    const populateCurrencySelects = () => {
        const sorted = [...currencies].sort((a, b) => a.name.localeCompare(b.name));
        sorted.forEach(currency => {
            ['fromCurrencySelect', 'toCurrencySelect'].forEach(sel => {
                const opt = document.createElement('option');
                opt.value = currency.code;
                opt.textContent = `${currency.name} (${currency.code})`;
                elements[sel].appendChild(opt);
            });
        });
        elements.fromCurrencySelect.value = 'BRL';
        elements.toCurrencySelect.value = 'USD';
        updateCurrencySymbols();

        // Gráfico: apenas moedas fiduciárias
        sorted.filter(c => c.type === 'fiat' && c.code !== 'BRL').forEach(currency => {
            const opt = document.createElement('option');
            opt.value = currency.code;
            opt.textContent = `${currency.name} (${currency.code})`;
            elements.chartCurrencySelect.appendChild(opt);
        });
        elements.chartCurrencySelect.value = 'USD';
    };

    // =========================
    // Eventos
    // =========================
    const setupEventListeners = () => {
        elements.convertButton.addEventListener('click', convertCurrency);
        elements.swapButton.addEventListener('click', swapCurrencies);
        elements.amountInput.addEventListener('input', convertCurrency);
        elements.fromCurrencySelect.addEventListener('change', () => {
            updateCurrencySymbols();
            convertCurrency();
        });
        elements.toCurrencySelect.addEventListener('change', () => {
            updateCurrencySymbols();
            convertCurrency();
        });
        elements.refreshButton.addEventListener('click', fetchExchangeRates);

        elements.showHistoryButton.addEventListener('click', toggleHistory);
        elements.clearHistoryButton.addEventListener('click', clearHistory);

        elements.showChartsButton.addEventListener('click', toggleCharts);
        elements.chartCurrencySelect.addEventListener('change', fetchHistoricalRates);
        elements.chartDaysSelect.addEventListener('change', fetchHistoricalRates);

        elements.findNearbyButton.addEventListener('click', getUserLocation);
        elements.useLocationButton.addEventListener('click', getUserLocation);
        elements.exchangeSearch.addEventListener('input', () => loadExchangePlaces(elements.exchangeSearch.value));
    };

    // =========================
    // Funções principais
    // =========================

    // Atualiza os símbolos das moedas
    const updateCurrencySymbols = () => {
        const from = currencies.find(c => c.code === elements.fromCurrencySelect.value);
        const to = currencies.find(c => c.code === elements.toCurrencySelect.value);
        elements.fromSymbol.textContent = from ? from.symbol : '';
        elements.toSymbol.textContent = to ? to.symbol : '';
    };

    // Busca taxas de câmbio (API ou mock)
    const fetchExchangeRates = () => {
        elements.refreshButton.innerHTML = '<i class="fas fa-sync-alt loading me-1"></i> Atualizando';
        elements.refreshButton.disabled = true;

        fetch(`https://v6.exchangerate-api.com/v6/c21c18d2c8296ca0f593c7f2/latest/BRL`)
            .then(r => r.json())
            .then(data => {
                if (data.result === 'success') {
                    exchangeRates = data.conversion_rates;
                    lastUpdate = new Date(data.time_last_update_utc);
                    updateUI();
                    convertCurrency();
                } else {
                    useMockData();
                }
            })
            .catch(() => useMockData())
            .finally(() => {
                elements.refreshButton.innerHTML = '<i class="fas fa-sync-alt me-1"></i> Atualizar';
                elements.refreshButton.disabled = false;
            });
    };

    // Mock de taxas de câmbio
    const useMockData = () => {
        const baseRates = {
            BRL: 1, USD: 0.20, EUR: 0.18, GBP: 0.16, JPY: 28.50, ARS: 50.75, AUD: 0.29, CAD: 0.26, CHF: 0.17,
            CNY: 1.39, CLP: 170.50, MXN: 3.60, NZD: 0.32, SEK: 2.05, NOK: 2.10, DKK: 1.35, ZAR: 3.70, RUB: 15.80,
            INR: 16.40, TRY: 5.20, HKD: 1.56, SGD: 0.27, THB: 7.10, IDR: 3000, KRW: 260, AED: 0.73, SAR: 0.75,
            PLN: 0.85, HUF: 72.50, CZK: 4.60, BTC: 0.0000042, ETH: 0.000065, LTC: 0.0012, XRP: 3.80, USDT: 0.20
        };
        exchangeRates = {};
        for (const c in baseRates) {
            const variation = (Math.random() * 0.02) - 0.01;
            exchangeRates[c] = baseRates[c] * (1 + variation);
        }
        lastUpdate = new Date();
        updateUI();
        convertCurrency();
    };

    // Atualiza a interface
    const updateUI = () => {
        if (lastUpdate) {
            elements.lastUpdateSpan.textContent = `Última atualização: ${lastUpdate.toLocaleString('pt-BR', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            })}`;
        }
        updateRatesTable();
    };

    // Atualiza tabela de taxas
    const updateRatesTable = () => {
        elements.ratesTable.innerHTML = '';
        const sorted = [...currencies].sort((a, b) => a.name.localeCompare(b.name));
        sorted.forEach(currency => {
            if (currency.code !== 'BRL' && exchangeRates[currency.code]) {
                const rate = (1 / exchangeRates[currency.code]).toFixed(4);
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>
                        <strong>${currency.code}</strong> - ${currency.name}
                        ${currency.type === 'crypto' ? '<span class="badge bg-secondary ms-2">Crypto</span>' : ''}
                    </td>
                    <td class="text-end">${rate}</td>
                `;
                row.addEventListener('click', () => {
                    elements.toCurrencySelect.value = currency.code;
                    updateCurrencySymbols();
                    convertCurrency();
                });
                elements.ratesTable.appendChild(row);
            }
        });
    };

    // Conversão de moedas
    const convertCurrency = () => {
        const amount = parseFloat(elements.amountInput.value);
        const from = elements.fromCurrencySelect.value;
        const to = elements.toCurrencySelect.value;

        if (isNaN(amount) || amount < 0) {
            elements.resultInput.value = 'Valor inválido';
            return;
        }

        let result;
        if (from === 'BRL') {
            result = amount * exchangeRates[to];
        } else if (to === 'BRL') {
            result = amount * (1 / exchangeRates[from]);
        } else {
            result = amount * (1 / exchangeRates[from]) * exchangeRates[to];
        }
        displayResult(result, to);
        addToHistory(amount, from, to, result);
    };

    // Exibe o resultado da conversão
    const displayResult = (value, code) => {
        const currency = currencies.find(c => c.code === code);
        elements.resultInput.value = currency ? formatCurrency(value, code, currency.type) : 'Moeda não suportada';
    };

    // Troca moedas selecionadas
    const swapCurrencies = () => {
        const temp = elements.fromCurrencySelect.value;
        elements.fromCurrencySelect.value = elements.toCurrencySelect.value;
        elements.toCurrencySelect.value = temp;
        updateCurrencySymbols();
        convertCurrency();
    };

    // Histórico de conversões
    const addToHistory = (amount, from, to, result) => {
        const fromObj = currencies.find(c => c.code === from);
        const toObj = currencies.find(c => c.code === to);
        const entry = {
            date: new Date(),
            amount,
            fromCurrency: from,
            fromSymbol: fromObj ? fromObj.symbol : '',
            toCurrency: to,
            toSymbol: toObj ? toObj.symbol : '',
            result
        };
        conversionHistory.unshift(entry);
        if (conversionHistory.length > 50) conversionHistory = conversionHistory.slice(0, 50);
        localStorage.setItem('conversionHistory', JSON.stringify(conversionHistory));
        loadConversionHistory();
    };

    const loadConversionHistory = () => {
        elements.historyTable.innerHTML = '';
        if (conversionHistory.length === 0) {
            elements.historyTable.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-muted py-3">
                        Nenhuma conversão registrada ainda.
                    </td>
                </tr>
            `;
            return;
        }
        conversionHistory.forEach(entry => {
            const row = document.createElement('tr');
            const dateStr = new Date(entry.date).toLocaleString('pt-BR', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', hour12: false
            });
            const amountStr = `${entry.fromSymbol} ${entry.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
            const toObj = currencies.find(c => c.code === entry.toCurrency);
            let resultStr = toObj && toObj.type === 'crypto'
                ? `${entry.result.toLocaleString('pt-BR', { minimumFractionDigits: 6, maximumFractionDigits: 8 })} ${entry.toCurrency}`
                : entry.toSymbol + ' ' + entry.result.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
            row.innerHTML = `
                <td>${dateStr}</td>
                <td>${amountStr}</td>
                <td>${entry.fromCurrency} → ${entry.toCurrency}</td>
                <td>${resultStr}</td>
            `;
            elements.historyTable.appendChild(row);
        });
    };

    const clearHistory = () => {
        if (confirm('Tem certeza que deseja limpar todo o histórico de conversões?')) {
            conversionHistory = [];
            localStorage.removeItem('conversionHistory');
            loadConversionHistory();
        }
    };

    // Alternância de histórico e gráficos
    const toggleHistory = () => {
        elements.chartsCard.classList.add('d-none');
        elements.historyCard.classList.toggle('d-none');
        elements.showHistoryButton.classList.toggle('active', !elements.historyCard.classList.contains('d-none'));
        elements.showChartsButton.classList.remove('active');
    };

    const toggleCharts = () => {
        elements.historyCard.classList.add('d-none');
        elements.chartsCard.classList.toggle('d-none');
        elements.showChartsButton.classList.toggle('active', !elements.chartsCard.classList.contains('d-none'));
        elements.showHistoryButton.classList.remove('active');
        if (!elements.chartsCard.classList.contains('d-none')) fetchHistoricalRates();
    };

    // =========================
    // Casas de câmbio próximas
    // =========================

    const loadExchangePlaces = async (filter = '') => {
        elements.exchangePlacesDiv.innerHTML = '<div class="text-center py-3"><i class="fas fa-spinner fa-spin me-2"></i>Buscando casas de câmbio...</div>';
        try {
            let places = [];
            if (userLocation) {
                places = await fetchNearbyExchangePlaces(userLocation.latitude, userLocation.longitude);
            } else {
                const majorCities = [
                    { name: "São Paulo", lat: -23.5505, lng: -46.6333 },
                    { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
                    { name: "Belo Horizonte", lat: -19.9167, lng: -43.9345 }
                ];
                for (const city of majorCities) {
                    const cityPlaces = await fetchNearbyExchangePlaces(city.lat, city.lng);
                    places = [...places, ...cityPlaces];
                }
            }
            places = filterUniquePlaces(places);
            if (filter) {
                const lowerFilter = filter.toLowerCase();
                places = places.filter(place =>
                    place.name.toLowerCase().includes(lowerFilter) ||
                    (place.vicinity && place.vicinity.toLowerCase().includes(lowerFilter))
                );
            }
            if (places.length === 0) {
                showAlert('Nenhuma casa de câmbio encontrada.', 'warning');
                return;
            }
            renderExchangePlaces(places);
        } catch (error) {
            console.error('Erro ao buscar casas de câmbio:', error);
            showAlert('Não foi possível carregar as casas de câmbio. <button class="btn btn-sm btn-outline-primary mt-2" onclick="loadExchangePlaces()">Tentar novamente</button>');
        }
    };

    const fetchNearbyExchangePlaces = async (lat, lng) => {
        // Simulação de chamada à API
        return new Promise(resolve => {
            setTimeout(() => resolve(generateMockPlaces(lat, lng)), 800);
        });
    };

    const generateMockPlaces = (lat, lng) => {
        const placeNames = [
            "Câmbio Seguro", "Money Exchange", "Banco Global", "Turismo Câmbio", "Câmbio Express", "Euro Câmbio",
            "Dólar Direto", "Cambio Fácil", "Exchange Now", "Best Rate", "Quick Change", "Travel Money"
        ];
        const places = [];
        const count = 3 + Math.floor(Math.random() * 5);
        for (let i = 0; i < count; i++) {
            const offsetLat = (Math.random() * 0.02) - 0.01;
            const offsetLng = (Math.random() * 0.02) - 0.01;
            const rating = 3.5 + Math.random() * 1.5;
            const buyRate = 5.00 + (Math.random() * 0.20);
            const sellRate = buyRate + 0.05 + (Math.random() * 0.10);
            places.push({
                name: placeNames[Math.floor(Math.random() * placeNames.length)],
                geometry: { location: { lat: lat + offsetLat, lng: lng + offsetLng } },
                vicinity: `Rua ${Math.floor(Math.random() * 100)}, ${['São Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Curitiba', 'Salvador'][Math.floor(Math.random() * 5)]}`,
                rating: parseFloat(rating.toFixed(1)),
                user_ratings_total: Math.floor(Math.random() * 100),
                buyRate: parseFloat(buyRate.toFixed(2)),
                sellRate: parseFloat(sellRate.toFixed(2)),
                opening_hours: { open_now: Math.random() > 0.3 }
            });
        }
        return places;
    };

    const filterUniquePlaces = places => {
        const uniqueNames = new Set();
        return places.filter(place => {
            if (uniqueNames.has(place.name)) return false;
            uniqueNames.add(place.name);
            return true;
        });
    };

    const renderExchangePlaces = places => {
        elements.exchangePlacesDiv.innerHTML = '';
        places.forEach(place => {
            const placeElement = document.createElement('div');
            placeElement.className = 'exchange-place mb-3 p-3 border rounded';
            let distanceInfo = '';
            if (userLocation) {
                const distance = calculateDistance(
                    userLocation.latitude, userLocation.longitude,
                    place.geometry.location.lat, place.geometry.location.lng
                );
                distanceInfo = `<p class="text-muted mb-1"><i class="fas fa-map-marker-alt me-1"></i> ${distance.toFixed(1)} km</p>`;
            }
            let openStatus = '';
            if (place.opening_hours) {
                openStatus = place.opening_hours.open_now
                    ? '<span class="badge bg-success me-2">Aberto agora</span>'
                    : '<span class="badge bg-danger me-2">Fechado</span>';
            }
            placeElement.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h5>${place.name}</h5>
                        <p class="text-muted mb-1"><i class="fas fa-map-marker-alt me-1"></i> ${place.vicinity}</p>
                        ${distanceInfo}
                    </div>
                    <div class="text-end">
                        ${openStatus}
                        <div class="place-rating mt-1">
                            ${generateRatingStars(place.rating)}
                            <small>${place.rating} (${place.user_ratings_total})</small>
                        </div>
                    </div>
                </div>
                <div class="row mt-3">
                    <div class="col-6">
                        <p class="mb-1"><strong>Compra:</strong> R$ ${place.buyRate.toFixed(2)}</p>
                    </div>
                    <div class="col-6">
                        <p class="mb-1"><strong>Venda:</strong> R$ ${place.sellRate.toFixed(2)}</p>
                    </div>
                </div>
                <div class="mt-2">
                    <button class="btn btn-sm btn-outline-primary" onclick="window.open('https://www.google.com/maps/search/?api=1&query=${place.geometry.location.lat},${place.geometry.location.lng}&query_place_id=${encodeURIComponent(place.name)}', '_blank')">
                        <i class="fas fa-map-marked-alt me-1"></i> Ver no mapa
                    </button>
                </div>
            `;
            elements.exchangePlacesDiv.appendChild(placeElement);
        });
    };

    const generateRatingStars = rating => {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5 ? 1 : 0;
        let html = '';
        for (let i = 0; i < full; i++) html += '<i class="fas fa-star text-warning"></i>';
        if (half) html += '<i class="fas fa-star-half-alt text-warning"></i>';
        for (let i = full + half; i < 5; i++) html += '<i class="far fa-star text-warning"></i>';
        return html;
    };

    // Distância entre dois pontos (Haversine)
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const toRad = deg => deg * Math.PI / 180;
        const R = 6371;
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    // Geolocalização do usuário
    const getUserLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocalização não é suportada pelo seu navegador.');
            return;
        }
        elements.useLocationButton.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>';
        elements.useLocationButton.disabled = true;
        elements.locationStatus.textContent = 'Obtendo localização...';
        navigator.geolocation.getCurrentPosition(
            position => {
                userLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                elements.locationStatus.textContent = 'Mostrando casas de câmbio próximas a você';
                loadExchangePlaces(elements.exchangeSearch.value);
                elements.useLocationButton.innerHTML = '<i class="fas fa-location-arrow"></i>';
                elements.useLocationButton.disabled = false;
            },
            error => {
                console.error('Erro ao obter localização:', error);
                alert('Não foi possível obter sua localização. Verifique as permissões do navegador.');
                elements.locationStatus.textContent = 'Mostrando casas de câmbio em cidades principais';
                elements.useLocationButton.innerHTML = '<i class="fas fa-location-arrow"></i>';
                elements.useLocationButton.disabled = false;
                loadExchangePlaces(elements.exchangeSearch.value);
            }
        );
    };

    // =========================
    // Gráficos históricos
    // =========================
    const fetchHistoricalRates = () => {
        const currency = elements.chartCurrencySelect.value;
        const days = parseInt(elements.chartDaysSelect.value, 10);
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - days);

        fetch(`https://v6.exchangerate-api.com/v6/c21c18d2c8296ca0f593c7f2/history/BRL/${startDate.toISOString().split('T')[0]}/${endDate.toISOString().split('T')[0]}`)
            .then(r => r.json())
            .then(data => {
                if (data.result === 'success') {
                    renderChart(data, currency);
                } else {
                    useMockHistoricalData(currency, days);
                }
            })
            .catch(() => useMockHistoricalData(currency, days));
    };

    const useMockHistoricalData = (currency, days) => {
        const labels = [];
        const rates = [];
        const today = new Date();
        for (let i = days; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            labels.push(date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            let baseRate;
            switch (currency) {
                case 'USD': baseRate = 0.20; break;
                case 'EUR': baseRate = 0.18; break;
                case 'GBP': baseRate = 0.16; break;
                case 'ARS': baseRate = 50.75; break;
                default: baseRate = 0.20;
            }
            const variation = (Math.random() * 0.04) - 0.02;
            const rate = baseRate * (1 + (variation * (i / days)));
            rates.push(1 / rate);
        }
        renderChart(labels, rates, currency);
    };

    const renderChart = (labels, rates, currency) => {
        const ctx = document.getElementById('exchangeRateChart').getContext('2d');
        if (currencyChart) currencyChart.destroy();
        const currencyObj = currencies.find(c => c.code === currency);
        const currencyName = currencyObj ? currencyObj.name : currency;
        currencyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: `BRL para ${currencyName} (${currency})`,
                    data: rates,
                    borderColor: 'rgba(13, 110, 253, 1)',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        callbacks: {
                            label: ctx => `1 ${currency} = R$ ${ctx.raw.toFixed(4)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: { display: true, text: `Valor em BRL` }
                    },
                    x: { title: { display: true, text: 'Data' } }
                }
            }
        });
    };

    // =========================
    // Tema escuro/claro
    // =========================
    const setupThemeToggle = () => {
        const themeToggle = document.createElement('button');
        themeToggle.id = 'themeToggle';
        themeToggle.className = 'btn btn-sm btn-outline-secondary ms-2';
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        document.querySelector('.navbar-actions').appendChild(themeToggle);

        themeToggle.addEventListener('click', () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            document.documentElement.setAttribute('data-theme', isDark ? 'light' : 'dark');
            themeToggle.innerHTML = isDark ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
            localStorage.setItem('theme', isDark ? 'light' : 'dark');
        });

        if (localStorage.getItem('theme') === 'dark' ||
            (window.matchMedia('(prefers-color-scheme: dark)').matches && !localStorage.getItem('theme'))) {
            document.documentElement.setAttribute('data-theme', 'dark');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
    };

    // =========================
    // Background animado
    // =========================
    const setupAnimatedBackground = () => {
        const animatedBg = document.querySelector('.animated-bg');
        if (!animatedBg) return;
        animatedBg.innerHTML = '';
        for (let i = 0; i < 15; i++) {
            const dollar = document.createElement('div');
            dollar.className = 'dollar-sign';
            dollar.textContent = '$';
            dollar.style.opacity = '0';
            dollar.style.left = `${Math.random() * 100}%`;
            dollar.style.top = `${10 + Math.random() * 80}%`;
            const size = 16 + Math.random() * 20;
            dollar.style.fontSize = `${size}px`;
            const duration = 15 + Math.random() * 15;
            const delay = Math.random() * 5;
            dollar.style.animation = `float ${duration}s linear ${delay}s infinite`;
            dollar.style.color = `rgba(16, 185, 129, ${0.1 + Math.random() * 0.1})`;
            animatedBg.appendChild(dollar);
        }
    };

    // =========================
    // Inicialização global
    // =========================
    document.addEventListener('DOMContentLoaded', () => {
        init();
        setupThemeToggle();
        setupAnimatedBackground();
    });

})();