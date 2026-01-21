import { LEVEL } from '../core/constants.js';

export class Menu extends Phaser.Scene
{
    constructor()
    {
        super({key:'menu'});
    }

    preload()
    { //Carga assets en memoria
        this.cameras.main.setBackgroundColor('#000');
        
        this.load.setPath('assets/sprites/static');
        this.load.image('dust','spr_dustTrail.png');
        this.load.image('key','spr_key.png');
        this.load.image('potion','spr_potion.png');
        this.load.image('spike','spr_spike.png');
        
        this.load.setPath('assets/sprites/spritesheets');
        this.load.spritesheet('door','spr_door.png',
        {frameWidth:16,frameHeight:16});
        this.load.spritesheet('npc','spr_npc.png',
        {frameWidth:16,frameHeight:16});
        this.load.spritesheet('stairs','spr_stairs.png',
        {frameWidth:16,frameHeight:16});
        this.load.spritesheet('student','spr_student.png',
        {frameWidth:16,frameHeight:16});
        
        this.load.setPath('assets/tiled/tilesets');   
        this.load.image('ts-monochrome_tilemap_transparent','ts-monochrome_tilemap_transparent.png');

        this.load.setPath('assets/sprites/ui');
        this.load.image('interact','spr_interact.png');
        this.load.image('lvl1_msg','spr_level1_message.png');
        this.load.image('lvl2_msg','spr_level2_message.png');
        this.load.image('lvl3_msg','spr_level3_message.png');
        this.load.image('lvl4_msg','spr_level4_message.png');
                
        this.load.setPath('assets/fonts/');
        this.load.bitmapFont('LvlFont','DTM.png','DTM.fnt');
        this.load.bitmapFont('UItext','DSW15.png','DSW15.fnt');

        this.load.setPath('assets/sounds'); 
        //Música ambiente escena credits
        this.load.audio('snd_ambientCredits','snd_ambientCredits.mp3');
        //Música ambiente escena nivel level
        this.load.audio('snd_ambientLevel','snd_ambientLevel.mp3');
        //Música ambiente escena nivel mainMenu
        this.load.audio('snd_ambientMainMenu','snd_ambientMainMenu.mp3');
        //SFX de subir/bajar escaleras
        this.load.audio('snd_climb','snd_climb.mp3');
        //SFX de cerrar la puerta (al entrar por la puerta de salida)
        this.load.audio('snd_closeDoor','snd_closeDoor.wav');
        //SFX al hacer dash
        this.load.audio('snd_dash','snd_dash.wav');
        //SFX al morir por pinchos
        this.load.audio('snd_death','snd_death.wav');
        //SFX al pasar por una puerta cerrada con llave
        this.load.audio('snd_findKey','snd_findKey.wav');
        //SFX al caer al suelo desde el aire y tb el del botón del mainMenu
        this.load.audio('snd_grounded','snd_grounded.mp3');
        //SFX al saltar
        this.load.audio('snd_jump','snd_jump.wav');
        //SFX al coger llave
        this.load.audio('snd_pickUpKey','snd_pickUpKey.wav');
        //SFX al coger un powerUp (o perderlos)
        this.load.audio('snd_potion','snd_potion.wav');
        //SFX al caminar
        this.load.audio('snd_walk','snd_walk.wav');
        //SFX al hacer zoom
        this.load.audio('snd_zoom','snd_zoom.wav');
        //SFX al interactuar con el NPC para obtener isntrucciones
        this.load.audio('snd_msg','snd_msg.wav');
    }

    create()
    { //Pinta assets en pantalla
        const wide = this.scale.width;
        const high = this.scale.height;

        this.loadAnimations();
        this.btnClickSfx = this.sound.add('snd_grounded', Phaser.Sound.BaseSound);
        this.ambientMenu = this.sound.add('snd_ambientMainMenu', { loop: true, volume: 0.5 });
        this.ambientMenu.play();
        this.events.on('shutdown', () =>
        {
            if (this.ambientMenu && this.ambientMenu.isPlaying)
            {
                this.ambientMenu.stop();
            }
        });
        
        //Inicializo la UI
        this.titleText = this.add.bitmapText
        (
            wide/2,50,
            'LvlFont',
            'LITTLE THINGS',
            50  
        ).setOrigin(0.5);
        
        this.titleText = this.add.bitmapText
        (
            wide/2+120,80,
            'LvlFont',
            'Phaser Edition',
            20  
        ).setOrigin(1,0.5);

        //Personajes animados del menu
        this.student = this.add.sprite(wide/2 - 85, 110, 'student')
        .setOrigin(0.5,1);
        this.student.anims.play('student_idle', true);
        this.npc = this.add.sprite(wide/2 + 85, 110, 'npc')
        .setOrigin(0.5,1)
        .setTint(0xA4167F);
        this.npc.anims.play('npc_idle', true);

        //Boton con 4 estados (idle, hover, down, disabled)
        const buttonStates =
        {
            idle: { fill: 0x2B2B2B, stroke: 0x9B9B9B, text: 0xFFFFFF, alpha: 1 },
            hover: { fill: 0x3D3D3D, stroke: 0xC2C2C2, text: 0xFFFFFF, alpha: 1 },
            down: { fill: 0x1F1F1F, stroke: 0xFFFFFF, text: 0xFFFFFF, alpha: 1 },
            disabled: { fill: 0x161616, stroke: 0x4A4A4A, text: 0x8A8A8A, alpha: 0.6 }
        };

        let buttonEnabled = true;
        const btn = this.add.rectangle(wide/2, high/2 + 80, 200, 48, buttonStates.idle.fill)
        .setStrokeStyle(2, buttonStates.idle.stroke)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

        const btnLabel = this.add.bitmapText(wide/2, high/2 + 80, 'UItext', 'START', 16)
        .setOrigin(0.5);

        const setButtonState = (stateKey) =>
        {
            const state = buttonStates[stateKey];
            btn.setFillStyle(state.fill, state.alpha);
            btn.setStrokeStyle(2, state.stroke, state.alpha);
            btnLabel.setTint(state.text);
            btnLabel.setAlpha(state.alpha);
        };

        const setEnabled = (enabled) =>
        {
            buttonEnabled = enabled;
            btn.disableInteractive();
            if (enabled)
            {
                btn.setInteractive({ useHandCursor: true });
                setButtonState('idle');
            }
            else
            {
                setButtonState('disabled');
            }
        };

        btn.on('pointerover', () =>
        {
            if (buttonEnabled) setButtonState('hover');
        });
        btn.on('pointerout', () =>
        {
            if (buttonEnabled) setButtonState('idle');
        });
        btn.on('pointerdown', () =>
        {
            if (buttonEnabled) setButtonState('down');
        });
        btn.on('pointerup', () =>
        {
            if (!buttonEnabled) return;
            this.btnClickSfx.play();
            LEVEL.LEVEL_ACTUAL = 1;
            this.scene.start('level');
        });
    }

    loadAnimations()
    {
        this.anims.create(
        {
            key: 'student_idle',
            frames:this.anims.generateFrameNumbers('student', 
            {start:0, end: 2}),
            frameRate: 3,
            repeat: -1
        });
        
        this.anims.create(
        {
            key: 'student_walk',
            frames:this.anims.generateFrameNumbers('student', 
            {start:12, end: 15}),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create(
        {
            key: 'student_climb',
            frames:this.anims.generateFrameNumbers('student', 
            {start:24, end: 25}),
            frameRate: 4,
            repeat: -1
        });
        this.anims.create(
        {
            key: 'npc_idle',
            frames:this.anims.generateFrameNumbers('npc', { frames: [0, 5] }),
            frameRate: 4,
            repeat: -1
        });      
    }    
} 
