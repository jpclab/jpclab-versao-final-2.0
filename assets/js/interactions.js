// Custom Cursor Logic
const cursor = document.getElementById('cursor');
const hoverElements = document.querySelectorAll('.cursor-hover');
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (cursor && hasFinePointer) {
    let cursorX = -100;
    let cursorY = -100;
    let cursorFrame = 0;

    document.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;
        if (cursorFrame) return;
        cursorFrame = window.requestAnimationFrame(() => {
            cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
            cursorFrame = 0;
        });
    }, { passive: true });

    hoverElements.forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('hovered'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('hovered'));
    });
} else if (cursor) {
    cursor.remove();
}

// Preloader Logic
window.addEventListener('load', () => {
    const progress = document.getElementById('loader-progress');
    const preloader = document.getElementById('preloader');
    if (!progress || !preloader) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compactExperience = window.matchMedia('(max-width: 767px)').matches;
    let alreadyPresented = false;

    try {
        alreadyPresented = sessionStorage.getItem('jpc-intro-seen') === '1';
        sessionStorage.setItem('jpc-intro-seen', '1');
    } catch (error) {
        alreadyPresented = false;
    }

    const finishLoading = () => {
        progress.style.width = '100%';
        preloader.classList.add('loaded');
        document.querySelector('#hero')?.classList.add('hero-revealed');
        window.setTimeout(revealOnScroll, 120);
    };

    if (alreadyPresented || reducedMotion) {
        finishLoading();
        return;
    }

    const duration = compactExperience ? 380 : 620;
    const startedAt = performance.now();

    const animateProgress = (now) => {
        const ratio = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - ratio, 3);
        progress.style.width = `${Math.round(eased * 100)}%`;
        if (ratio < 1) {
            requestAnimationFrame(animateProgress);
        } else {
            window.setTimeout(finishLoading, compactExperience ? 60 : 110);
        }
    };

    requestAnimationFrame(animateProgress);
});

// PARALLAX ENGINE
let ticking = false;
const parallaxEnabled = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)').matches;

function updateParallax() {
    const parallaxElements = document.querySelectorAll('.parallax-element');
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;

    parallaxElements.forEach(el => {
        const speed = parseFloat(el.getAttribute('data-parallax-speed')) || 0.1;
        const rect = el.parentElement.getBoundingClientRect();
        const elementTop = rect.top;
        const elementHeight = rect.height;

        if (elementTop < windowHeight && elementTop + elementHeight > 0) {
            let yPos = 0;
            const center = windowHeight / 2;
            const elCenter = elementTop + (elementHeight / 2);
            const diff = center - elCenter;
            yPos = diff * speed;

            el.style.transform = `translateY(${yPos}px)`;
        }
    });
    ticking = false;
}

if (parallaxEnabled) {
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateParallax);
            ticking = true;
        }
    }, { passive: true });

    updateParallax();
}

// Reveal on Scroll
let revealObserver = null;

function activateReveal(reveal) {
    if (!reveal || reveal.classList.contains('active')) return;
    reveal.classList.add('active');
    reveal.querySelectorAll('.counter').forEach(counter => {
        if (counter.classList.contains('counted')) return;
        counter.classList.add('counted');
        animateCounter(counter);
    });
    if (revealObserver) revealObserver.unobserve(reveal);
}

function revealOnScroll() {
    const reveals = Array.from(document.querySelectorAll('.reveal:not(.active)'));
    if (!reveals.length) return;

    if ('IntersectionObserver' in window) {
        if (!revealObserver) {
            revealObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) activateReveal(entry.target);
                });
            }, {
                rootMargin: '0px 0px -8% 0px',
                threshold: 0.01
            });
        }
        reveals.forEach(reveal => revealObserver.observe(reveal));
        return;
    }

    const windowHeight = window.innerHeight;
    reveals.forEach(reveal => {
        if (reveal.getBoundingClientRect().top < windowHeight - 80) {
            activateReveal(reveal);
        }
    });
}

// Counter
function animateCounter(el) {
    const target = +el.getAttribute('data-target');
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 2000;
    const start = performance.now();

    function update(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.min(target, Math.ceil(target * eased));
        el.innerText = `${prefix}${current}${suffix}`;
        if (progress < 1) window.requestAnimationFrame(update);
    }

    window.requestAnimationFrame(update);
}

revealOnScroll();

// CAROUSEL STACK LOGIC
const cardsContainer = document.getElementById('cards-container');
const dots = [
    document.getElementById('dot-1'),
    document.getElementById('dot-2'),
    document.getElementById('dot-3'),
    document.getElementById('dot-4')
];

let currentCard = 1;
let isAnimating = false;

function updateDots() {
    if (!cardsContainer) return;
    dots.forEach((dot, index) => {
        if (index === currentCard - 1) {
            dot.className = 'cursor-hover w-3 h-3 rounded-full bg-[#2563EB] transition-all duration-300 scale-125 shadow-[0_0_10px_#2563EB]';
        } else {
            dot.className = 'cursor-hover w-2 h-2 rounded-full bg-white/20 hover:bg-white/50 transition-all duration-300';
        }
    });
}

function setActiveCard(cardNumber) {
    if (!cardsContainer) return;
    if (isAnimating || cardNumber === currentCard) return;

    isAnimating = true;
    cardsContainer.className = `stack-section card-${cardNumber}-active relative`;
    currentCard = cardNumber;
    updateDots();

    setTimeout(() => {
        isAnimating = false;
    }, 800);
}

dots.forEach((dot, index) => {
    if (dot) {
        dot.addEventListener('click', () => {
            setActiveCard(index + 1);
        });
    }
});

// Auto-rotate cards only while the component is visible.
if (cardsContainer) {
    let stackTimer = 0;
    let stackInView = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const stopStackRotation = () => {
        window.clearTimeout(stackTimer);
        stackTimer = 0;
    };

    const scheduleStackRotation = () => {
        stopStackRotation();
        if (!stackInView || document.hidden || reducedMotion.matches) return;
        stackTimer = window.setTimeout(() => {
            if (!isAnimating) {
                const nextCard = currentCard === 4 ? 1 : currentCard + 1;
                setActiveCard(nextCard);
            }
            scheduleStackRotation();
        }, 5000);
    };

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
            stackInView = entries[0].isIntersecting;
            if (stackInView) scheduleStackRotation();
            else stopStackRotation();
        }, { threshold: 0.08 }).observe(cardsContainer);
    } else {
        stackInView = true;
        scheduleStackRotation();
    }

    document.addEventListener('visibilitychange', scheduleStackRotation);
}

// SERVICES TAB SWITCHING LOGIC
const tabs = document.querySelectorAll('.tab-btn');
const grids = document.querySelectorAll('.service-grid');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => {
            t.className = 'tab-btn cursor-hover px-6 py-2 text-xs font-semibold uppercase tracking-wide rounded text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-300';
        });
        tab.className = 'tab-btn cursor-hover px-6 py-2 text-xs font-semibold uppercase tracking-wide rounded bg-[#2563EB]/80 backdrop-blur-md text-white shadow-lg shadow-blue-900/20 transition-all duration-300';

        const target = tab.getAttribute('data-tab');
        grids.forEach(grid => {
            if (grid.id === `grid-${target}`) {
                grid.classList.remove('hidden');
                requestAnimationFrame(() => {
                    grid.classList.remove('opacity-0', 'transform', 'translate-y-4');
                });
            } else {
                grid.classList.add('opacity-0', 'transform', 'translate-y-4');
                setTimeout(() => {
                    if (grid.id !== `grid-${target}`) grid.classList.add('hidden');
                }, 500);
            }
        });
    });
});

// PORTFOLIO FILTER LOGIC
const filterButtons = document.querySelectorAll('#portfolio-filter .filter-btn');
const galleryItems = document.querySelectorAll('.gallery-item');

filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        filterButtons.forEach(b => {
            b.className = 'filter-btn cursor-pointer px-4 py-2 text-[10px] uppercase tracking-widest font-semibold text-gray-500 hover:text-white transition-all duration-300 rounded-full';
            b.innerHTML = b.textContent.trim();
        });

        btn.className = 'filter-btn cursor-pointer px-4 py-2 text-[10px] uppercase tracking-widest font-semibold text-white bg-white/10 rounded-full shadow-inner transition-all duration-300 flex items-center gap-2';
        const text = btn.textContent.trim();
        btn.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#2563EB] shadow-[0_0_10px_#2563EB]"></span> ${text}`;

        const filter = btn.getAttribute('data-filter');

        galleryItems.forEach(item => {
            if (filter === 'all' || item.getAttribute('data-category') === filter) {
                item.classList.remove('hidden-item');
                requestAnimationFrame(() => {
                    item.classList.remove('fading-out');
                });
            } else {
                item.classList.add('fading-out');
                setTimeout(() => {
                    item.classList.add('hidden-item');
                }, 500);
            }
        });
    });
});

// MOBILE NAVIGATION
const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');

if (mobileMenuButton && mobileMenu) {
    const setMobileMenuState = (isOpen) => {
        mobileMenu.classList.toggle('hidden', !isOpen);
        mobileMenu.setAttribute('aria-hidden', String(!isOpen));
        mobileMenuButton.setAttribute('aria-expanded', String(isOpen));
        mobileMenuButton.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
    };

    const closeMobileMenu = () => {
        setMobileMenuState(false);
    };

    mobileMenuButton.addEventListener('click', () => {
        const willOpen = mobileMenu.classList.contains('hidden');
        setMobileMenuState(willOpen);
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
            closeMobileMenu();
            mobileMenuButton.focus();
        }
    });

    document.addEventListener('pointerdown', event => {
        const target = event.target;
        if (
            !mobileMenu.classList.contains('hidden') &&
            !mobileMenu.contains(target) &&
            !mobileMenuButton.contains(target)
        ) {
            closeMobileMenu();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth >= 1024) closeMobileMenu();
    });
}

// JPC ASSIST — GUIDED FAQ AND CLIENT QUALIFICATION
(() => {
    const trigger = document.getElementById('jpc-assist-trigger');
    const panel = document.getElementById('jpc-assist-panel');
    const backdrop = document.getElementById('jpc-assist-backdrop');
    const closeButton = document.getElementById('jpc-assist-close');
    const body = document.getElementById('jpc-assist-body');
    const progress = document.getElementById('jpc-assist-progress');
    const progressBar = document.getElementById('jpc-assist-progress-bar');
    const progressLabel = document.getElementById('jpc-assist-progress-label');

    if (!trigger || !panel || !backdrop || !closeButton || !body || !progress || !progressBar || !progressLabel) {
        return;
    }

    const whatsappNumber = '5537999891234';
    const totalSteps = 7;
    let lastFocusedElement = null;

    const state = {
        step: 0,
        questions: [],
        answers: {},
        answerIds: {},
        recommendation: null,
        faqContext: ''
    };

    const services = [
        {
            id: 'site',
            label: 'Criar um site',
            description: 'Começar uma presença digital profissional.',
            icon: 'lucide:layout-template'
        },
        {
            id: 'improve',
            label: 'Melhorar meu site',
            description: 'Corrigir visual, velocidade ou conversão.',
            icon: 'lucide:gauge'
        },
        {
            id: 'traffic',
            label: 'Tráfego pago',
            description: 'Atrair mais pessoas e gerar oportunidades.',
            icon: 'lucide:chart-no-axes-combined'
        },
        {
            id: 'identity',
            label: 'Identidade visual',
            description: 'Profissionalizar a imagem da marca.',
            icon: 'lucide:palette'
        },
        {
            id: 'automation',
            label: 'Automação e IA',
            description: 'Otimizar atendimento e processos.',
            icon: 'lucide:bot'
        },
        {
            id: 'unsure',
            label: 'Ainda não sei',
            description: 'Quero ajuda para encontrar a solução.',
            icon: 'lucide:compass'
        }
    ];

    const painOptions = {
        site: [
            ['no-site', 'Ainda não tenho um site', 'Minha marca depende apenas das redes sociais.'],
            ['credibility', 'Falta credibilidade', 'Preciso transmitir mais confiança e profissionalismo.'],
            ['contacts', 'Recebo poucos contatos', 'Quero transformar visitas em conversas comerciais.'],
            ['presentation', 'Não consigo apresentar tudo', 'Meus serviços e diferenciais não estão claros.']
        ],
        improve: [
            ['outdated', 'Visual desatualizado', 'O site não representa mais o nível da marca.'],
            ['mobile', 'Ruim ou lento no celular', 'A experiência mobile afasta possíveis clientes.'],
            ['conversion', 'Não gera contatos', 'As pessoas visitam, mas não entram em contato.'],
            ['maintenance', 'É difícil atualizar', 'Preciso de uma estrutura mais simples e organizada.']
        ],
        traffic: [
            ['start-ads', 'Não sei como anunciar', 'Quero começar com uma estratégia segura.'],
            ['no-return', 'Anúncios sem retorno', 'Já investi, mas os resultados não foram consistentes.'],
            ['few-leads', 'Poucos leads e vendas', 'Preciso aumentar a entrada de oportunidades.'],
            ['scale', 'Quero escalar', 'Já tenho uma oferta validada e quero crescer.']
        ],
        identity: [
            ['amateur', 'Minha marca parece amadora', 'A imagem atual não transmite profissionalismo.'],
            ['inconsistent', 'Não tenho padrão visual', 'Cada material parece pertencer a uma marca diferente.'],
            ['positioning', 'Meu posicionamento não está claro', 'Quero ser percebido da forma correta.'],
            ['launch-brand', 'Estou lançando uma marca', 'Preciso começar com uma identidade consistente.']
        ],
        automation: [
            ['slow-service', 'Atendimento demora', 'Leads esperam demais por uma resposta.'],
            ['manual-work', 'Muitas tarefas manuais', 'Perco tempo repetindo processos operacionais.'],
            ['lost-leads', 'Leads se perdem', 'Falta organização no acompanhamento comercial.'],
            ['scale-process', 'Quero crescer sem aumentar a equipe', 'Preciso ganhar eficiência com automação.']
        ],
        unsure: [
            ['low-sales', 'Quero vender mais', 'Preciso entender o que está travando meu crescimento.'],
            ['online-presence', 'Minha presença digital está fraca', 'Não consigo transmitir o valor do negócio.'],
            ['organization', 'Minha comunicação está confusa', 'Quero organizar marca, site e estratégia.'],
            ['diagnosis', 'Preciso de um diagnóstico', 'Quero uma recomendação antes de decidir.']
        ]
    };

    const faqItems = [
        {
            id: 'deadline',
            question: 'Quanto tempo leva para ter meu site pronto?',
            answer: 'A maioria dos projetos fica pronta entre 3 e 7 dias após o briefing e o recebimento dos materiais. Projetos maiores ou com integrações especiais recebem um cronograma próprio.',
            service: 'site'
        },
        {
            id: 'plans',
            question: 'Qual plano de site é ideal para mim?',
            answer: 'O Essencial atende uma presença institucional direta; o Profissional adiciona uma estrutura mais robusta e integração estratégica com WhatsApp; o Performance Digital inclui 30 dias de gestão de tráfego para acelerar a aquisição.',
            service: 'site'
        },
        {
            id: 'traffic',
            question: 'Como funciona o tráfego pago?',
            answer: 'A JPC LAB planeja, configura, acompanha e otimiza as campanhas. O valor do plano cobre a gestão; o investimento colocado nos anúncios é definido e pago separadamente pelo cliente.',
            service: 'traffic'
        },
        {
            id: 'payment',
            question: 'Como funciona o pagamento?',
            answer: 'Normalmente trabalhamos com 50% na aprovação da proposta e 50% na entrega. Projetos maiores podem receber uma condição intermediária definida na proposta.',
            service: 'unsure'
        },
        {
            id: 'remote',
            question: 'Vocês atendem outras cidades e estados?',
            answer: 'Sim. O atendimento é 100% remoto para todo o Brasil, com alinhamentos por videochamada, WhatsApp e ferramentas de colaboração.',
            service: 'unsure'
        },
        {
            id: 'updates',
            question: 'Posso atualizar o site depois?',
            answer: 'Sim. Dependendo da solução escolhida, você poderá atualizar conteúdos ou contar com a JPC LAB para manutenção, melhorias e novas etapas do projeto.',
            service: 'improve'
        },
        {
            id: 'materials',
            question: 'O que preciso enviar para começar?',
            answer: 'Começamos com informações sobre o negócio, serviços, público, referências e objetivo. Se ainda não tiver textos ou uma direção clara, o briefing ajuda a organizar tudo.',
            service: 'site'
        }
    ];

    const commonGoals = [
        ['leads', 'Gerar mais contatos', 'Transformar interesse em conversas comerciais.'],
        ['authority', 'Fortalecer autoridade', 'Elevar a percepção de valor e confiança.'],
        ['sales', 'Vender mais', 'Aumentar oportunidades e conversões.'],
        ['launch', 'Lançar algo novo', 'Apresentar uma nova marca, produto ou serviço.']
    ];

    const stages = [
        ['idea', 'Ainda é uma ideia', 'Estou estruturando o negócio ou projeto.'],
        ['starting', 'Estou começando', 'Já iniciei, mas ainda preciso organizar a presença digital.'],
        ['operating', 'Negócio em operação', 'Já tenho clientes e quero melhorar os resultados.'],
        ['established', 'Marca consolidada', 'Quero ganhar escala, eficiência ou posicionamento.']
    ];

    const urgencies = [
        ['urgent', 'O quanto antes', 'Preciso avançar nos próximos dias.'],
        ['15-days', 'Em até 15 dias', 'Tenho uma prioridade ou lançamento próximo.'],
        ['30-days', 'Neste mês', 'Quero planejar e executar com tranquilidade.'],
        ['planning', 'Estou pesquisando', 'Ainda estou avaliando possibilidades.']
    ];

    const budgetOptions = {
        traffic: [
            ['traffic-entry', 'Até R$ 397', 'Quero começar com 15 dias de gestão.'],
            ['traffic-mid', 'De R$ 397 a R$ 697', 'Busco acompanhamento durante 30 dias.'],
            ['traffic-high', 'De R$ 697 a R$ 1.197', 'Quero dados, testes e mais tempo para escalar.'],
            ['guidance', 'Preciso de orientação', 'Quero entender o investimento indicado.']
        ],
        digital: [
            ['site-entry', 'Até R$ 797', 'Busco uma presença institucional essencial.'],
            ['site-mid', 'De R$ 797 a R$ 1.497', 'Quero uma estrutura mais completa e robusta.'],
            ['site-high', 'De R$ 1.497 a R$ 1.997+', 'Quero performance e aquisição de clientes.'],
            ['guidance', 'Preciso de orientação', 'Quero entender a solução de melhor custo-benefício.']
        ],
        custom: [
            ['custom-entry', 'Até R$ 797', 'Quero começar por uma primeira etapa.'],
            ['custom-mid', 'De R$ 797 a R$ 1.497', 'Busco uma solução estruturada.'],
            ['custom-high', 'Acima de R$ 1.497', 'Quero uma solução mais completa ou personalizada.'],
            ['guidance', 'Preciso de orientação', 'Prefiro receber uma recomendação.']
        ]
    };

    const escapeHtml = (value = '') => String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    const icon = (name, size = 17) =>
        `<span class="iconify" data-icon="${name}" data-width="${size}" aria-hidden="true"></span>`;

    const optionMarkup = (option, key) => {
        const [id, label, description] = option;
        return `
            <button class="jpc-assist-option cursor-hover" type="button" data-answer-key="${key}" data-answer-id="${id}" data-answer-label="${escapeHtml(label)}">
                <span class="jpc-assist-option-icon">${icon('lucide:arrow-up-right', 15)}</span>
                <span><strong>${escapeHtml(label)}</strong><small>${escapeHtml(description)}</small></span>
            </button>
        `;
    };

    const setProgress = (current = 0) => {
        if (!current) {
            progress.classList.remove('is-visible');
            progress.setAttribute('aria-hidden', 'true');
            progressBar.style.width = '0%';
            return;
        }

        progress.classList.add('is-visible');
        progress.setAttribute('aria-hidden', 'false');
        progressBar.style.width = `${Math.min(100, (current / totalSteps) * 100)}%`;
        progressLabel.textContent = `Etapa ${current}/${totalSteps}`;
    };

    const setBody = (markup, focusSelector = null) => {
        body.innerHTML = markup;
        body.scrollTop = 0;
        requestAnimationFrame(() => {
            const focusTarget = focusSelector ? body.querySelector(focusSelector) : null;
            if (focusTarget) focusTarget.focus();
        });
    };

    const resetState = () => {
        state.step = 0;
        state.questions = [];
        state.answers = {};
        state.answerIds = {};
        state.recommendation = null;
        state.faqContext = '';
    };

    const renderHome = (reset = false) => {
        if (reset) resetState();
        setProgress(0);
        const serviceButtons = services.map(service => `
            <button class="jpc-assist-option cursor-hover" type="button" data-service="${service.id}">
                <span class="jpc-assist-option-icon">${icon(service.icon, 16)}</span>
                <span><strong>${escapeHtml(service.label)}</strong><small>${escapeHtml(service.description)}</small></span>
            </button>
        `).join('');

        setBody(`
            <p class="jpc-assist-eyebrow">Diagnóstico rápido</p>
            <h2 class="jpc-assist-title">O que você precisa resolver agora?</h2>
            <p class="jpc-assist-description">Escolha uma opção. As próximas perguntas serão adaptadas ao seu objetivo para preparar um briefing realmente útil.</p>
            <div class="jpc-assist-grid">${serviceButtons}</div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="faq">${icon('lucide:circle-help', 15)} Tirar uma dúvida</button>
            </div>
        `);
    };

    const buildQuestions = (serviceId) => {
        const budgetType = serviceId === 'traffic'
            ? 'traffic'
            : ['site', 'improve', 'unsure'].includes(serviceId)
                ? 'digital'
                : 'custom';

        return [
            {
                key: 'pain',
                eyebrow: 'Principal desafio',
                title: 'Qual é a maior dor hoje?',
                description: 'Essa resposta ajuda a identificar o ponto que precisa de mais atenção.',
                options: painOptions[serviceId] || painOptions.unsure
            },
            {
                key: 'goal',
                eyebrow: 'Resultado desejado',
                title: 'O que você mais quer conquistar?',
                description: 'Vamos alinhar a solução ao resultado que realmente importa.',
                options: commonGoals
            },
            {
                key: 'stage',
                eyebrow: 'Momento do negócio',
                title: 'Em qual fase sua marca está?',
                description: 'O nível de maturidade muda a estratégia e a prioridade do projeto.',
                options: stages
            },
            {
                key: 'urgency',
                eyebrow: 'Prazo e prioridade',
                title: 'Quando você pretende começar?',
                description: 'Isso ajuda a entender a urgência e organizar a execução.',
                options: urgencies
            },
            {
                key: 'budget',
                eyebrow: 'Faixa de investimento',
                title: 'Qual faixa faz sentido neste momento?',
                description: 'Não é um compromisso. Serve apenas para indicar uma solução realista.',
                options: budgetOptions[budgetType]
            }
        ];
    };

    const startQualification = (serviceId) => {
        const pendingFaqContext = state.faqContext;
        resetState();
        state.faqContext = pendingFaqContext;
        const service = services.find(item => item.id === serviceId) || services[services.length - 1];
        state.answers.service = service.label;
        state.answerIds.service = service.id;
        state.questions = buildQuestions(service.id);
        state.step = 0;
        renderQuestion();
    };

    const renderQuestion = () => {
        const question = state.questions[state.step];
        if (!question) {
            renderContact();
            return;
        }

        setProgress(state.step + 2);
        setBody(`
            <p class="jpc-assist-eyebrow">${escapeHtml(question.eyebrow)}</p>
            <h2 class="jpc-assist-title">${escapeHtml(question.title)}</h2>
            <p class="jpc-assist-description">${escapeHtml(question.description)}</p>
            <div class="jpc-assist-grid">
                ${question.options.map(option => optionMarkup(option, question.key)).join('')}
            </div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="back">${icon('lucide:arrow-left', 14)} Voltar</button>
            </div>
        `);
    };

    const renderContact = () => {
        setProgress(7);
        setBody(`
            <p class="jpc-assist-eyebrow">Última etapa</p>
            <h2 class="jpc-assist-title">Como podemos chamar você?</h2>
            <p class="jpc-assist-description">Adicione apenas o necessário. Você poderá revisar tudo antes de abrir o WhatsApp.</p>
            <form class="jpc-assist-form" id="jpc-assist-contact-form" novalidate>
                <div class="jpc-assist-field" data-field="name">
                    <label for="jpc-assist-name">Seu nome *</label>
                    <input id="jpc-assist-name" name="name" type="text" maxlength="70" autocomplete="name" placeholder="Como você se chama?" value="${escapeHtml(state.answers.name || '')}" required/>
                    <span class="jpc-assist-field-error">Digite seu nome para continuar.</span>
                </div>
                <div class="jpc-assist-field">
                    <label for="jpc-assist-company">Empresa ou segmento</label>
                    <input id="jpc-assist-company" name="company" type="text" maxlength="90" autocomplete="organization" placeholder="Ex.: Clínica, loja, profissional autônomo" value="${escapeHtml(state.answers.company || '')}"/>
                </div>
                <div class="jpc-assist-field">
                    <label for="jpc-assist-details">Algo importante que devemos saber?</label>
                    <textarea id="jpc-assist-details" name="details" maxlength="500" placeholder="Conte um pouco mais sobre a situação atual.">${escapeHtml(state.answers.details || state.faqContext || '')}</textarea>
                </div>
                <div class="jpc-assist-actions">
                    <button class="jpc-assist-secondary cursor-hover" type="button" data-action="back">${icon('lucide:arrow-left', 14)} Voltar</button>
                    <button class="jpc-assist-primary cursor-hover" type="submit">Ver diagnóstico ${icon('lucide:arrow-right', 15)}</button>
                </div>
            </form>
        `, '#jpc-assist-name');
    };

    const getRecommendation = () => {
        const service = state.answerIds.service;
        const budget = state.answerIds.budget;
        const stage = state.answerIds.stage;
        const goal = state.answerIds.goal;

        if (service === 'traffic') {
            if (budget === 'traffic-high' || stage === 'established' || goal === 'sales') {
                return {
                    title: 'Plano Tráfego Escala • R$ 1.197',
                    copy: 'Dois meses de gestão para acumular dados, testar públicos e trabalhar a evolução das campanhas.'
                };
            }
            if (budget === 'traffic-mid' || stage === 'operating') {
                return {
                    title: 'Plano Tráfego Performance • R$ 697',
                    copy: 'Trinta dias de acompanhamento, otimizações e análise mais consistente dos resultados.'
                };
            }
            return {
                title: 'Plano Tráfego Essencial • R$ 397',
                copy: 'Quinze dias de gestão para configurar, validar a estratégia e iniciar as campanhas.'
            };
        }

        if (service === 'site' || service === 'improve' || service === 'unsure') {
            if (budget === 'site-high' || goal === 'sales' || (stage === 'established' && service !== 'unsure')) {
                return {
                    title: 'Plano Performance Digital • R$ 1.997',
                    copy: 'Site completo com foco em conversão e 30 dias de gestão de tráfego para acelerar a aquisição.'
                };
            }
            if (budget === 'site-mid' || service === 'improve' || goal === 'leads' || stage === 'operating') {
                return {
                    title: 'Plano Profissional • R$ 1.497',
                    copy: 'Estrutura mais robusta, presença profissional e integração estratégica com WhatsApp.'
                };
            }
            return {
                title: 'Plano Essencial • R$ 797',
                copy: 'Site institucional direto e responsivo para estabelecer uma presença digital profissional.'
            };
        }

        if (service === 'identity') {
            return {
                title: 'Identidade visual sob medida',
                copy: 'O escopo ideal depende do estágio da marca e dos materiais necessários. O briefing já aponta a direção inicial.'
            };
        }

        return {
            title: 'Automação e IA sob medida',
            copy: 'A recomendação será definida após mapear o processo atual, os gargalos e as integrações necessárias.'
        };
    };

    const buildWhatsappUrl = () => {
        const answer = key => state.answers[key] || 'Não informado';
        const recommendation = state.recommendation || getRecommendation();
        const lines = [
            'Olá! Fiz o diagnóstico pelo JPC Assist e gostaria de conversar sobre meu projeto.',
            '',
            '*BRIEFING INICIAL*',
            `Nome: ${answer('name')}`,
            `Empresa/segmento: ${answer('company')}`,
            `Serviço procurado: ${answer('service')}`,
            `Principal dor: ${answer('pain')}`,
            `Objetivo: ${answer('goal')}`,
            `Momento do negócio: ${answer('stage')}`,
            `Prazo: ${answer('urgency')}`,
            `Faixa de investimento: ${answer('budget')}`,
            `Direcionamento inicial: ${recommendation.title}`,
            `Observações: ${answer('details')}`,
            '',
            'Podemos avaliar o melhor caminho para este projeto?'
        ];
        return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    };

    const renderSummary = () => {
        state.recommendation = getRecommendation();
        setProgress(7);
        const rows = [
            ['Serviço', state.answers.service],
            ['Principal dor', state.answers.pain],
            ['Objetivo', state.answers.goal],
            ['Momento', state.answers.stage],
            ['Prazo', state.answers.urgency],
            ['Investimento', state.answers.budget]
        ].map(([label, value]) => `
            <div class="jpc-assist-summary-row">
                <small>${escapeHtml(label)}</small>
                <strong>${escapeHtml(value || 'Não informado')}</strong>
            </div>
        `).join('');

        const whatsappUrl = buildWhatsappUrl();
        setBody(`
            <p class="jpc-assist-eyebrow">Diagnóstico concluído</p>
            <h2 class="jpc-assist-title">${escapeHtml(state.answers.name)}, seu briefing está pronto.</h2>
            <p class="jpc-assist-description">Este é um direcionamento inicial. A JPC LAB confirmará o melhor escopo depois de entender os detalhes do projeto.</p>
            <div class="jpc-assist-summary">${rows}</div>
            <div class="jpc-assist-recommendation">
                <small>Solução com maior aderência</small>
                <strong>${escapeHtml(state.recommendation.title)}</strong>
                <p>${escapeHtml(state.recommendation.copy)}</p>
            </div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="edit">${icon('lucide:pencil', 14)} Editar</button>
                <a class="jpc-assist-primary cursor-hover" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer">
                    <img class="jpc-social-icon jpc-social-icon--cta" src="assets/whatsapp-icon.svg" alt="" width="16" height="16" aria-hidden="true"/>
                    Enviar briefing
                </a>
            </div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="restart">${icon('lucide:rotate-ccw', 14)} Refazer diagnóstico</button>
            </div>
        `);
    };

    const renderFaq = () => {
        setProgress(0);
        const faqButtons = faqItems.map(item => `
            <button class="jpc-assist-faq-button cursor-hover" type="button" data-faq-id="${item.id}">
                <span>${escapeHtml(item.question)}</span>
                ${icon('lucide:chevron-right', 15)}
            </button>
        `).join('');

        setBody(`
            <p class="jpc-assist-eyebrow">Dúvidas rápidas</p>
            <h2 class="jpc-assist-title">O que você gostaria de saber?</h2>
            <p class="jpc-assist-description">Selecione uma pergunta para receber uma resposta direta.</p>
            <div class="jpc-assist-faq-list">${faqButtons}</div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="home">${icon('lucide:arrow-left', 14)} Voltar ao início</button>
            </div>
        `);
    };

    const renderFaqAnswer = (faqId) => {
        const faq = faqItems.find(item => item.id === faqId);
        if (!faq) {
            renderFaq();
            return;
        }

        state.faqContext = `Minha dúvida inicial era: ${faq.question}`;
        setProgress(0);
        setBody(`
            <p class="jpc-assist-eyebrow">Resposta rápida</p>
            <h2 class="jpc-assist-title">${escapeHtml(faq.question)}</h2>
            <div class="jpc-assist-answer"><p>${escapeHtml(faq.answer)}</p></div>
            <div class="jpc-assist-actions">
                <button class="jpc-assist-secondary cursor-hover" type="button" data-action="faq">${icon('lucide:arrow-left', 14)} Outras dúvidas</button>
                <button class="jpc-assist-primary cursor-hover" type="button" data-service="${faq.service}">Avaliar meu projeto ${icon('lucide:arrow-right', 15)}</button>
            </div>
        `);
    };

    const goBack = () => {
        if (!state.questions.length) {
            renderHome();
            return;
        }

        if (state.step > 0) {
            state.step -= 1;
            renderQuestion();
        } else {
            renderHome();
        }
    };

    const openAssistant = () => {
        lastFocusedElement = document.activeElement;
        panel.classList.add('is-open');
        backdrop.classList.add('is-open');
        panel.setAttribute('aria-hidden', 'false');
        backdrop.setAttribute('aria-hidden', 'false');
        trigger.setAttribute('aria-expanded', 'true');
        document.body.classList.add('jpc-assist-lock');
        window.setTimeout(() => closeButton.focus(), 60);
    };

    const closeAssistant = () => {
        panel.classList.remove('is-open');
        backdrop.classList.remove('is-open');
        panel.setAttribute('aria-hidden', 'true');
        backdrop.setAttribute('aria-hidden', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('jpc-assist-lock');
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            window.setTimeout(() => lastFocusedElement.focus(), 40);
        }
    };

    trigger.addEventListener('click', () => {
        if (panel.classList.contains('is-open')) {
            closeAssistant();
        } else {
            openAssistant();
        }
    });

    closeButton.addEventListener('click', closeAssistant);
    backdrop.addEventListener('click', closeAssistant);

    body.addEventListener('click', event => {
        const serviceButton = event.target.closest('[data-service]');
        if (serviceButton) {
            startQualification(serviceButton.getAttribute('data-service'));
            return;
        }

        const answerButton = event.target.closest('[data-answer-key]');
        if (answerButton) {
            const key = answerButton.getAttribute('data-answer-key');
            state.answerIds[key] = answerButton.getAttribute('data-answer-id');
            state.answers[key] = answerButton.getAttribute('data-answer-label');
            state.step += 1;
            if (state.step >= state.questions.length) {
                renderContact();
            } else {
                renderQuestion();
            }
            return;
        }

        const faqButton = event.target.closest('[data-faq-id]');
        if (faqButton) {
            renderFaqAnswer(faqButton.getAttribute('data-faq-id'));
            return;
        }

        const actionButton = event.target.closest('[data-action]');
        if (!actionButton) return;

        const action = actionButton.getAttribute('data-action');
        if (action === 'faq') renderFaq();
        if (action === 'home') renderHome();
        if (action === 'back') goBack();
        if (action === 'edit') renderContact();
        if (action === 'restart') renderHome(true);
    });

    body.addEventListener('submit', event => {
        if (event.target.id !== 'jpc-assist-contact-form') return;
        event.preventDefault();

        const form = event.target;
        const nameInput = form.elements.name;
        const nameField = form.querySelector('[data-field="name"]');
        const name = nameInput.value.trim();

        if (!name) {
            nameField.classList.add('is-invalid');
            nameInput.focus();
            return;
        }

        nameField.classList.remove('is-invalid');
        state.answers.name = name;
        state.answers.company = form.elements.company.value.trim() || 'Não informado';
        state.answers.details = form.elements.details.value.trim() || 'Não informado';
        renderSummary();
    });

    body.addEventListener('input', event => {
        if (event.target.name === 'name' && event.target.value.trim()) {
            const field = event.target.closest('[data-field="name"]');
            if (field) field.classList.remove('is-invalid');
        }
    });

    panel.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const focusable = Array.from(panel.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter(element => element.offsetParent !== null);

        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && panel.classList.contains('is-open')) {
            closeAssistant();
        }
    });

renderHome(true);
})();

// Mobile touch feedback: lightweight glow and press response for interactive controls.
(() => {
    const mobilePointer = window.matchMedia('(max-width: 767px) and (pointer: coarse)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.addEventListener('pointerdown', event => {
        if (!mobilePointer.matches || reducedMotion.matches) return;

        const target = event.target.closest('a[href], button:not([disabled]), [role="button"]');
        if (!target || target.closest('[aria-hidden="true"]')) return;

        const rect = target.getBoundingClientRect();
        const flash = document.createElement('span');
        const computedPosition = window.getComputedStyle(target).position;

        flash.className = 'mobile-touch-flash';
        flash.setAttribute('aria-hidden', 'true');
        flash.style.left = `${event.clientX - rect.left}px`;
        flash.style.top = `${event.clientY - rect.top}px`;

        if (computedPosition === 'static') target.classList.add('mobile-touch-host');
        Array.from(target.children).forEach(child => {
            if (child.classList.contains('mobile-touch-flash')) child.remove();
        });
        target.appendChild(flash);
        target.classList.add('mobile-touch-pressed');

        window.setTimeout(() => {
            target.classList.remove('mobile-touch-pressed');
        }, 150);

        flash.addEventListener('animationend', () => {
            flash.remove();
            if (!target.querySelector('.mobile-touch-flash')) {
                target.classList.remove('mobile-touch-host');
            }
        }, { once: true });
    }, { passive: true });
})();
