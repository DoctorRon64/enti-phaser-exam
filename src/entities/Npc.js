import { EVENTS } from '../core/events.js';

export class Npc extends Phaser.Physics.Arcade.Sprite 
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
        this.body.debugShowBody = true;
        this.body.debugShowVelocity = true;
        this.setTint(0x8a2be2);

        // anim
        if (this.scene.anims.exists('npc_idle'))
            this.anims.play('npc_idle', true);

        // Zona NPC
        this.zone = this.scene.add.zone(this.x, this.y, this.width + 32, this.height + 16)
        .setOrigin(0.5, 1);
        this.scene.physics.add.existing(this.zone);
        this.zone.body.setAllowGravity(false);
        this.zone.body.setImmovable(true);
        this.zone.body.debugShowBody = false;
        this.zone.body.debugShowVelocity = false;
        this.zone.body.debugBodyColor = 0xffffff;

        this.scene.game.events.on(EVENTS.STUDENT_READY, this.onStudentReady, this);

        // Aviso para objetos que necesitan overlap con NPC (pociones/pinchos)
        this.scene.game.events.emit('npc:ready', this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    onStudentReady(_student)
    {
        this.student = _student;
        this._studentInside = false;
    }

    preUpdate(time, delta)
    {
        super.preUpdate(time, delta);
        if (!this.student || !this.zone?.body) return;

        this.zone.setPosition(this.x, this.y);
        const inZone = Phaser.Geom.Intersects.RectangleToRectangle(
            this.student.getBounds(),
            this.zone.getBounds()
        );

        if (inZone && !this._studentInside)
        {
            this._studentInside = true;
            this.zone.body.debugBodyColor = 0x00ff00;
            this.scene.game.events.emit(EVENTS.NPC_STUDENT_IN_ZONE, { x: this.x, y: this.y });
        }
        else if (!inZone && this._studentInside)
        {
            this._studentInside = false;
            this.zone.body.debugBodyColor = 0xffffff;
            this.scene.game.events.emit(EVENTS.NPC_STUDENT_OUT_ZONE);
        }

    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_READY, this.onStudentReady, this);
    }
}
