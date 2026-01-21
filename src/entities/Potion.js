import { EVENTS } from '../core/events.js';

export class Potion extends Phaser.Physics.Arcade.Sprite 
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

        this.potionSound = this.scene.sound.add('snd_potion', { volume: 0.75 });

        const props = {};
        for (const p of (_tiledObj?.properties || []))
        {
            if (!p || !p.name) continue;
            props[String(p.name).toLowerCase()] = p.value;
        }
        this.effect = String(props.effect || props.type || 'none').toLowerCase();
        this.setPotionType(this.effect);

        this.student = null;
        this._studentInside = false;

        this.scene.game.events.on(EVENTS.STUDENT_READY, this.onStudentReady, this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    onStudentReady(_student)
    {
        this.student = _student;
        this._studentInside = false;
    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_READY, this.onStudentReady, this);
    }

    preUpdate(time, delta)
    {
        super.preUpdate(time, delta);
        if (!this.student) return;

        const inZone = Phaser.Geom.Intersects.RectangleToRectangle(
            this.student.getBounds(),
            this.getBounds()
        );

        if (inZone && !this._studentInside)
        {
            this._studentInside = true;
            this.potionSound.play();

            if (this.effect === 'dash') this.scene.game.events.emit(EVENTS.STUDENT_DASH);
            else if (this.effect === 'doublejump' || this.effect === 'double_jump') this.scene.game.events.emit(EVENTS.STUDENT_DOUBLE_JUMP);
            else this.scene.game.events.emit(EVENTS.STUDENT_NO_EFFECT);
        }
        else if (!inZone && this._studentInside)
        {
            this._studentInside = false;
        }
    }

    setPotionType(_potionType)
    {
        // No tenemos sprites por tipo, así que distinguimos por tinte.
        // (También sirve para “definir el estado inicial según efecto”)
        const normalized = String(_potionType || 'none').toLowerCase();
        this.clearTint();
        switch (normalized)
        {
            case 'dash':
                this.setTint(0x00ff6a);
                break;
            case 'doublejump':
            case 'double_jump':
                this.setTint(0x00aaff);
                break;
            case 'none':
            default:
                this.setTint(0xff00ff);
                break;
        }
    }
}
