import { LEVEL, STUDENT } from '../core/constants.js';
import { EVENTS } from '../core/events.js';

export class Student extends Phaser.Physics.Arcade.Sprite 
{
    constructor(_scene, _posX, _posY, _texture)
    {
        super(_scene, _posX, _posY, _texture);

        this.scene = _scene;
        this.scene.add.existing(this);
        this.scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);
        this.body.setSize(10, 14).setOffset(3, 2);
        this.body.setMaxVelocity(STUDENT.SPEED * 2, 600);

        // Input
        this.cursors = this.scene.input.keyboard.createCursorKeys();
        this.keyShift = this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

        // State
        this.facing = 1; // 1 right, -1 left
        this._wantsJump = false;
        this._jumpHold = 0;
        this._isClimbing = false;
        this._inStairs = false;
        this._autoMove = false;
        this._hasKey = false;
        this._powerTint = null;

        // PowerUps
        this.powerDash = false;
        this.powerDoubleJump = false;

        // Jumps
        this.maxJumps = STUDENT.MAX_JUMPS;
        this.jumpsLeft = this.maxJumps;
        this._wasOnFloor = false;

        // Sounds
        this.dashSound = this.scene.sound.add('snd_dash', { volume: 0.9 });
        this.jumpSound = this.scene.sound.add('snd_jump', { volume: 0.9 });
        this.groundedSound = this.scene.sound.add('snd_grounded', { volume: 0.8 });
        this.deathSound = this.scene.sound.add('snd_death', { volume: 0.9 });
        this.walkSound = this.scene.sound.add('snd_walk', { volume: 0.5, loop: true });
        this.climbSound = this.scene.sound.add('snd_climb', { volume: 0.5, loop: true });
        this.closeDoorSound = this.scene.sound.add('snd_closeDoor', { volume: 0.8 });
        this.findKeySound = this.scene.sound.add('snd_findKey', { volume: 0.8 });

        // Particles (Phaser build uses emitter directly; no createEmitter)
        this.dustEmitter = this.scene.add.particles(0, 0, 'dust', {
            speed: { min: 20, max: 60 },
            lifespan: 350,
            quantity: 3,
            scale: { start: 1, end: 0 },
            emitting: false
        });
        this.dustEmitter.setDepth(1);
        this._nextDust = 0;

        // Animations
        if (this.scene.anims.exists('student_idle')) this.anims.play('student_idle', true);

        // Listen events
        this.scene.game.events.on(EVENTS.STUDENT_DASH, () =>
        {
            this.powerDash = true;
            this.setPowerTint(0x00ff6a);
        }, this);
        this.scene.game.events.on(EVENTS.STUDENT_DOUBLE_JUMP, () =>
        {
            this.powerDoubleJump = true;
            this.setPowerTint(0x00aaff);
        }, this);
        this.scene.game.events.on(EVENTS.STUDENT_NO_EFFECT, () => this.disablePowerUps(), this);
        this.scene.game.events.on(EVENTS.STUDENT_PICKUP_KEY, () => { this._hasKey = true; }, this);
        this.scene.game.events.on(EVENTS.STUDENT_FIND_KEY, () => { this.findKeySound.play(); }, this);
        this.scene.game.events.on(EVENTS.STUDENT_DIED, () => this.dieAndReset(), this);
        this.scene.game.events.on(EVENTS.STUDENT_IN_OPENED_DOOR_ZONE, (payload) => this.startAutoMove(payload), this);

        this.scene.game.events.on('stairs:in', () => {
            this._inStairs = true;
            // si no se refresca el overlap, se limpia al poco
            this.scene.time.delayedCall(80, () => { this._inStairs = false; });
        }, this);
        this.scene.game.events.on('stairs:cap', () => { if (this._isClimbing) this.stopClimb(); }, this);

        this.scene.events.once('shutdown', this.cleanup, this);
        this.once('destroy', this.cleanup, this);
    }

    disablePowerUps()
    {
        this.powerDash = false;
        this.powerDoubleJump = false;
        this._powerTint = null;
        this.clearTint();
    }

    setPowerTint(color)
    {
        this._powerTint = color;
        this.setTint(color);
    }

    restorePowerTint()
    {
        if (this._powerTint)
        {
            this.setTint(this._powerTint);
        }
        else
        {
            this.clearTint();
        }
    }

    // --- Particles helpers ---
    emitWalkDust()
    {
        if (!this.dustEmitter) return;
        const y = this.body ? this.body.bottom - 1 : this.y;
        this.dustEmitter.explode(2, this.x, y);
    }
    emitJumpDust()
    {
        if (!this.dustEmitter) return;
        const y = this.body ? this.body.bottom - 1 : this.y;
        this.dustEmitter.explode(6, this.x, y);
    }
    emitLandDust()
    {
        if (!this.dustEmitter) return;
        const y = this.body ? this.body.bottom - 1 : this.y;
        this.dustEmitter.explode(8, this.x, y);
    }
    emitDashDust()
    {
        if (!this.dustEmitter) return;
        const y = this.body ? this.body.bottom - 1 : this.y;
        this.dustEmitter.explode(10, this.x - this.facing * 6, y);
    }
    emitDeathDust()
    {
        if (!this.dustEmitter) return;
        const y = this.body ? this.body.bottom - 1 : this.y;
        this.dustEmitter.explode(18, this.x, y);
    }

    // --- Movement ---
    startClimb()
    {
        if (this._isClimbing) return;
        this._isClimbing = true;
        this.body.setAllowGravity(false);
        this.body.setVelocityX(0);
        if (!this.climbSound.isPlaying) this.climbSound.play();
    }

    stopClimb()
    {
        this._isClimbing = false;
        this.body.setAllowGravity(true);
        this.body.setVelocityY(0);
        if (this.climbSound.isPlaying) this.climbSound.stop();
    }

    startAutoMove(payload)
    {
        if (!this.body) return;
        if (!payload || typeof payload.doorX !== 'number') return;
        if (this._autoMove) return;
        this._autoMove = true;
        this._autoDoor = payload?.door;
        this.body.setVelocity(0, 0);
        if (this.walkSound.isPlaying) this.walkSound.stop();
        if (this.climbSound.isPlaying) this.climbSound.stop();

        // Deshabilitar input: lo controlamos por tween
        this.scene.tweens.add({
            targets: this,
            x: payload.doorX,
            duration: 600,
            onUpdate: () => {
                const dir = Math.sign(payload.doorX - this.x);
                if (dir !== 0) this.facing = dir;
                this.setFlipX(this.facing < 0);
                if (this.scene.anims.exists('student_walk')) this.anims.play('student_walk', true);
            },
            onComplete: () => {
                // Fade out
                this.scene.tweens.add({
                    targets: this,
                    alpha: 0,
                    duration: 400,
                    onComplete: () => {
                        // Cerrar puerta + sonido
                        this.closeDoorSound.play();
                        if (this._autoDoor) this._autoDoor.setFrame(0);
                        this.scene.time.delayedCall(1000, () => {
                            // Siguiente nivel o créditos
                            if (LEVEL.LEVEL_ACTUAL < LEVEL.MAX_LEVELS)
                            {
                                LEVEL.LEVEL_ACTUAL += 1;
                                this.scene.scene.restart();
                            }
                            else
                            {
                                this.scene.scene.start('credits');
                            }
                        });
                    }
                });
            }
        });
    }

    dieAndReset()
    {
        if (!this.body) return;
        if (this._autoMove) return;
        this.deathSound.play();
        this.emitDeathDust();
        if (this.walkSound.isPlaying) this.walkSound.stop();
        if (this.climbSound.isPlaying) this.climbSound.stop();
        this.setTint(0xff0000);
        this.scene.time.delayedCall(450, () => {
            this.scene.scene.restart();
        });
    }

    cleanup()
    {
        if (!this.scene || !this.scene.game) return;
        this.scene.game.events.off(EVENTS.STUDENT_DASH, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_DOUBLE_JUMP, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_NO_EFFECT, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_PICKUP_KEY, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_FIND_KEY, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_DIED, null, this);
        this.scene.game.events.off(EVENTS.STUDENT_IN_OPENED_DOOR_ZONE, null, this);
        this.scene.game.events.off('stairs:in', null, this);
        this.scene.game.events.off('stairs:cap', null, this);
        if (this.dustEmitter) this.dustEmitter.destroy();
    }

    tryJump()
    {
        const onFloor = this.body.onFloor();
        if (onFloor)
        {
            this.jumpsLeft = this.powerDoubleJump ? 2 : 1;
        }

        if (this._isClimbing)
        {
            this.stopClimb();
        }

        if (!onFloor && !this.powerDoubleJump) return;
        if (this.jumpsLeft <= 0) return;

        this.jumpsLeft -= 1;
        this.jumpSound.play();
        this.emitJumpDust();
        this.body.setVelocityY(STUDENT.JUMP_FORCE);
        this._jumpHold = 0;
        this._wantsJump = true;
    }

    tryDash()
    {
        if (!this.powerDash) return;
        if (this._dashTimer && this._dashTimer > 0) return;
        this._dashTimer = 180; // ms
        this._dashCooldown = 450;
        this.dashSound.play();
        this.emitDashDust();
        this.body.setVelocityY(0);
        this.body.setVelocityX(this.facing * STUDENT.DASH_FORCE);
    }

    preUpdate(time, delta)
    {
        super.preUpdate(time, delta);

        if (this._autoMove) return;

        const dt = delta;

        // Dash timers
        if (this._dashCooldown && this._dashCooldown > 0) this._dashCooldown -= dt;
        if (this._dashTimer && this._dashTimer > 0)
        {
            this._dashTimer -= dt;
            if (this._dashTimer <= 0)
            {
                this.restorePowerTint();
                this.body.setVelocityX(0);
            }
        }

        // Landing detect
        const onFloor = this.body.onFloor();
        if (onFloor && !this._wasOnFloor)
        {
            this.groundedSound.play();
            this.emitLandDust();
            this.jumpsLeft = this.powerDoubleJump ? 2 : 1;
        }
        this._wasOnFloor = onFloor;

        // Climb: si estoy en escaleras y pulso arriba/abajo, inicio
        if (!this._isClimbing && this._inStairs && (this.cursors.up.isDown || this.cursors.down.isDown))
        {
            this.startClimb();
        }

        if (this._isClimbing)
        {
            // Salir en cualquier punto: si pulso izquierda/derecha o salto
            if (this.cursors.left.isDown || this.cursors.right.isDown)
            {
                this.stopClimb();
            }

            let vy = 0;
            if (this.cursors.up.isDown) vy = -STUDENT.CLIMB_SPEED;
            else if (this.cursors.down.isDown) vy = STUDENT.CLIMB_SPEED;
            this.body.setVelocity(0, vy);

            if (this.scene.anims.exists('student_climb')) this.anims.play('student_climb', true);
            return;
        }

        // Horizontal movement
        let vx = 0;
        if (this.cursors.left.isDown) { vx = -STUDENT.SPEED; this.facing = -1; }
        else if (this.cursors.right.isDown) { vx = STUDENT.SPEED; this.facing = 1; }

        // If dashing, keep velocity
        if (!this._dashTimer || this._dashTimer <= 0)
        {
            this.body.setVelocityX(vx);
        }

        this.setFlipX(this.facing < 0);

        // Animations + walk sound + walk particles
        const moving = Math.abs(this.body.velocity.x) > 5;
        if (moving && onFloor)
        {
            if (this.scene.anims.exists('student_walk')) this.anims.play('student_walk', true);
            if (!this.walkSound.isPlaying) this.walkSound.play();

            if (time > this._nextDust)
            {
                this._nextDust = time + STUDENT.NEXT_DUST_TIME;
                this.emitWalkDust();
            }
        }
        else
        {
            if (this.walkSound.isPlaying) this.walkSound.stop();
            if (onFloor)
            {
                if (this.scene.anims.exists('student_idle')) this.anims.play('student_idle', true);
            }
        }

        // Jump
        if (Phaser.Input.Keyboard.JustDown(this.cursors.space))
        {
            this.tryJump();
        }

        // Variable jump height (tap vs hold)
        if (this._wantsJump)
        {
            if (this.cursors.space.isDown && this.body.velocity.y < 0 && this._jumpHold < 160)
            {
                // empuje extra mientras se mantiene
                this.body.velocity.y += -10;
                this._jumpHold += dt;
            }
            else
            {
                this._wantsJump = false;
            }
        }

        // Air frame
        if (!onFloor)
        {
            this.anims.stop();
            // Frame distinto si estático o en movimiento
            this.setFrame(moving ? STUDENT.JUMP_MOVING_FRAME : STUDENT.JUMP_STATIC_FRAME);
        }

        // Dash trigger
        if (Phaser.Input.Keyboard.JustDown(this.keyShift) && (!this._dashCooldown || this._dashCooldown <= 0))
        {
            this.tryDash();
        }
    }
}
