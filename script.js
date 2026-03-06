document.addEventListener('DOMContentLoaded', () => {
    let gravityBroken = false;
    let timeoutId;
    
    // Select elements that will fall
    const elementsToBreak = [
        document.getElementById('logo'),
        document.getElementById('search-bar'),
        document.getElementById('btn-search'),
        document.getElementById('btn-lucky'),
        document.getElementById('btn-gravity')
    ];
    
    // Add header, footer links individually to make it more chaotic
    document.querySelectorAll('.nav-link, .profile-icon, .footer-links a, .footer-links').forEach(el => {
        elementsToBreak.push(el);
    });

    const btnGravity = document.getElementById('btn-gravity');
    
    // Trigger on button click
    btnGravity.addEventListener('click', (e) => {
        e.preventDefault();
        breakGravity();
    });

    // Auto trigger after 5 seconds
    timeoutId = setTimeout(() => {
        breakGravity();
    }, 5000);

    function breakGravity() {
        if (gravityBroken) return;
        gravityBroken = true;
        clearTimeout(timeoutId);

        // Subtly violent shake effect
        document.body.classList.add('shaking');
        
        // Optional explosive sound effect
        /*
        const audio = document.getElementById('explosion-sound');
        if(audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.log(e));
        }
        */

        // Wait a bit for dramatic effect before dropping
        setTimeout(() => {
            document.body.classList.remove('shaking');
            initPhysics();
        }, 800);
    }

    function initPhysics() {
        // Remove structural elements to prevent overlaps or scrolling issues
        document.querySelector('.footer').style.background = 'transparent';
        document.querySelector('.footer').style.border = 'none';

        // Matter.js Module aliases
        const Engine = Matter.Engine,
              Render = Matter.Render,
              Runner = Matter.Runner,
              Bodies = Matter.Bodies,
              Composite = Matter.Composite,
              Mouse = Matter.Mouse,
              MouseConstraint = Matter.MouseConstraint;

        // Create engine
        const engine = Engine.create();
        const world = engine.world;
        
        // Make gravity a bit stronger for that heavy falling feel
        engine.world.gravity.y = 1.8;

        const bodies = [];
        const domElements = [];

        // Set dimensions and create bodies
        elementsToBreak.forEach(el => {
            if(!el) return;
            const rect = el.getBoundingClientRect();
            
            // Set left and top to 0 for all elements,
            // we will position them purely using CSS transform relative to the top-left of the document
            el.style.left = '0px';
            el.style.top = '0px';
            el.style.margin = '0px';
            el.style.width = rect.width + 'px';
            el.style.height = rect.height + 'px';
            
            // Detach element from CSS flow
            el.classList.add('physics-el');

            // Apply different physics properites based on element type for variation
            let restitution = 0.6; // Bounciness
            let friction = 0.1;
            let density = 0.05;

            if (el.id === 'logo') {
                restitution = 0.3; // heavier thud
                density = 0.2; 
            } else if (el.classList.contains('btn')) {
                restitution = 0.9; // very bouncy buttons
            } else if (el.classList.contains('search-bar')) {
                density = 0.1;
                restitution = 0.4;
            }

            // Create rectangle body
            const body = Bodies.rectangle(
                rect.left + rect.width / 2, 
                rect.top + rect.height / 2, 
                rect.width, 
                rect.height, 
                { 
                    restitution: restitution,
                    frictionAir: 0.01,
                    friction: friction,
                    density: density
                }
            );

            // Explosive effect: give elements a random initial velocity outwards and upwards
            const explosiveForceX = (Math.random() - 0.5) * 30; // Random horizontal force
            const explosiveForceY = (Math.random() - 0.5) * 15 - 10; // Mostly upward force
            
            Matter.Body.setVelocity(body, {
                x: explosiveForceX,
                y: explosiveForceY
            });
            Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.4);

            bodies.push(body);
            domElements.push({ dom: el, body: body, w: rect.width, h: rect.height });
        });

        // Add Invisible borders (walls, floor, ceiling)
        const wallThickness = 200;
        let ground, ceiling, leftWall, rightWall;

        function updateWalls() {
            const width = window.innerWidth;
            const height = window.innerHeight;
            
            if(ground) Composite.remove(world, [ground, ceiling, leftWall, rightWall]);

            ground = Bodies.rectangle(width / 2, height + wallThickness / 2, width * 2, wallThickness, { isStatic: true, restitution: 0.4 });
            ceiling = Bodies.rectangle(width / 2, -wallThickness / 2, width * 2, wallThickness, { isStatic: true, restitution: 0.4 });
            leftWall = Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height * 2, { isStatic: true, restitution: 0.4 });
            rightWall = Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height * 2, { isStatic: true, restitution: 0.4 });
            
            Composite.add(world, [ground, ceiling, leftWall, rightWall]);
        }
        
        updateWalls();
        window.addEventListener('resize', updateWalls);

        // Add elements to the world
        Composite.add(world, bodies);

        // Add mouse control allowing the user to pick up and throw the elements
        const mouse = Mouse.create(document.body);
        const mouseConstraint = MouseConstraint.create(engine, {
            mouse: mouse,
            constraint: {
                stiffness: 0.2, // Elasticity of mouse grab
                render: {
                    visible: false
                }
            }
        });
        Composite.add(world, mouseConstraint);
        
        // Prevent scroll intercepting which causes erratic behaviour in Matter
        mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
        mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);

        // Start Physics Engine Runner
        const runner = Runner.create();
        Runner.run(runner, engine);

        // Sync visual DOM with physics simulation output
        Matter.Events.on(engine, 'afterUpdate', () => {
            for (let i = 0; i < domElements.length; i++) {
                const el = domElements[i].dom;
                const body = domElements[i].body;
                
                // Calculate correct top-left coordinate for `transform: translate()`
                // since the physics body defines its coordinate by the exact center of mass.
                const x = body.position.x - domElements[i].w / 2;
                const y = body.position.y - domElements[i].h / 2;
                
                el.style.transform = `translate(${x}px, ${y}px) rotate(${body.angle}rad)`;
            }
        });
    }
});
