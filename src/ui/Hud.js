import { LEVEL } from '../core/constants.js';
import { EVENTS } from '../core/events.js';

export class Hud extends Phaser.Scene {
    constructor() {
      super({ key: 'hud' });
    }
  
    preload()
    { 

    }
    
    create()
    {
        const wide = this.scale.width;
        const high = this.scale.height;
        this.inNpcZone = false;
        this.msgVisible = false;

        this.lvlText = this.add.bitmapText(
            wide, high - 22,
            'UItext',
            `LEVEL ${LEVEL.LEVEL_ACTUAL}`,
            16
        ).setOrigin(1,0);
        this.lvlText.setScrollFactor(0);

        this.keyIcon = this.add.image(22, high - 22, 'key')
        .setOrigin(0,0)
        .setVisible(false);
        this.keyIcon.setScrollFactor(0);

        this.interactIcon = this.add.image(50, high - 22, 'interact')
        .setVisible(false);
        this.interactIcon.setScrollFactor(0);

        const levelMsgKey = `lvl${LEVEL.LEVEL_ACTUAL}_msg`;
        const msgKey = this.textures.exists(levelMsgKey) ? levelMsgKey : 'lvl1_msg';
        this.msgImage = null;
        if (this.textures.exists(msgKey))
        {
            this.msgImage = this.add.image(wide/2, high/2, msgKey)
            .setOrigin(0.5)
            .setVisible(false);
            this.msgImage.setScrollFactor(0);
        }

        this.msgSound = this.sound.add('snd_msg', Phaser.Sound.BaseSound);
        this.keyInteract = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        this.keyInteract.on('down', () =>
        {
            if (this.inNpcZone) this.handleInteract();
        });

        this.game.events.on(EVENTS.NPC_STUDENT_IN_ZONE, this.onNpcEnter, this);
        this.game.events.on(EVENTS.NPC_STUDENT_OUT_ZONE, this.onNpcLeave, this);
        this.game.events.off(EVENTS.NPC_STUDENT_INTERACT, this.handleInteract, this);
        this.game.events.on(EVENTS.STUDENT_PICKUP_KEY, this.onKeyPicked, this);
    }

    onNpcEnter(data)
    {
        this.inNpcZone = true;
        this.interactIcon.setVisible(true);
    }

    onNpcLeave()
    {
        this.inNpcZone = false;
        this.interactIcon.setVisible(false);
        if (this.msgVisible)
        {
            this.msgVisible = false;
            if (this.msgImage) this.msgImage.setVisible(false);
        }
    }

    onKeyPicked()
    {
        this.keyIcon.setVisible(true);
    }

    handleInteract()
    {
        if (!this.inNpcZone || !this.msgImage)
        {
            return;
        }

        if (this.msgVisible)
        {
            this.msgVisible = false;
            this.msgImage.setVisible(false);
            return;
        }

        this.msgVisible = true;
        this.msgImage
        .setPosition(this.scale.width/2, this.scale.height/2)
        .setScale(0.1)
        .setVisible(true);

        if (this.msgSound) this.msgSound.play();

        this.tweens.add({
            targets: this.msgImage,
            scale: 1,
            duration: 200,
            ease: 'Back.Out'
        });
    }
    
    update()
    {
    
    }

}
