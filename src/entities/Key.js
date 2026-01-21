import { EVENTS } from '../core/events.js';

export class Key extends Phaser.Physics.Arcade.Sprite 
{
    constructor(_scene, _posX, _posY, _texture, _tiledObj = null)
    {
        super(_scene, _posX, _posY, _texture);

        this.scene = _scene;
        this.tiled = _tiledObj;

        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);
        this.body.setAllowGravity(false);
        this.body.setImmovable(true);
        this.setTint(0x00ff6a);

        this.pickSound = this.scene.sound.add('snd_pickUpKey', { volume: 0.75 });

        this.scene.game.events.on(EVENTS.STUDENT_READY, this.onStudentReady, this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    onStudentReady(_student)
    {
        if (!this.scene || !this.scene.physics) return;
        this.scene.physics.add.overlap(_student, this, () =>
        {
            this.pickSound.play();
            this.scene.game.events.emit(EVENTS.STUDENT_PICKUP_KEY);
            this.destroy();
        }, null, this);
    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_READY, this.onStudentReady, this);
    }
}
