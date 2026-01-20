/**
 * 音频管理器 - 统一管理游戏中的所有BGM和音效
 */

class AudioManager {
    constructor() {
        this.sounds = {};
        this.bgm = null;
        this.currentBgm = null;
        this.isMuted = false;
        this.masterVolume = 1.0;  // 最大音量
        this.bgmVolume = 1.0;     // 最大音量
        this.sfxVolume = 1.0;     // 最大音量
        this.isReady = false;

        // 不再从localStorage恢复音量设置，始终使用最大音量

        this.initSounds();
        this.setupUserInteractionHandler();
    }

    /**
     * 初始化所有音效（使用Web Audio API生成）
     */
    initSounds() {
        // 由于没有实际音频文件，我们使用Web Audio API生成简单的音效
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            console.log('🎵 AudioContext创建成功，状态:', this.audioContext.state);
        } catch (e) {
            console.error('❌ AudioContext创建失败:', e);
            this.audioContext = null;
        }
    }

    /**
     * 设置用户交互处理器来启动AudioContext
     */
    setupUserInteractionHandler() {
        const resumeAudio = async () => {
            if (!this.audioContext) return;

            if (this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                    console.log('🎵 AudioContext已恢复，当前状态:', this.audioContext.state);
                    this.isReady = true;
                    // 播放一个测试音来确认
                    this.playTone(440, 0.1, 'sine', 0.1);
                } catch (e) {
                    console.error('❌ AudioContext恢复失败:', e);
                }
            } else if (this.audioContext.state === 'running') {
                this.isReady = true;
                console.log('✅ AudioContext已经在运行');
            }
        };

        // 在多种用户交互事件上尝试恢复音频
        const events = ['click', 'touchstart', 'keydown'];
        events.forEach(event => {
            document.addEventListener(event, resumeAudio, { once: true });
        });
    }

    /**
     * 生成简单的音效
     */
    async playTone(frequency, duration, type = 'sine', volume = 1) {
        if (this.isMuted || !this.audioContext) return;

        // 如果AudioContext被暂停，尝试恢复
        if (this.audioContext.state === 'suspended') {
            try {
                await this.audioContext.resume();
                console.log('🎵 AudioContext自动恢复');
            } catch (e) {
                console.error('❌ AudioContext恢复失败:', e);
                return;
            }
        }

        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.frequency.value = frequency;
            oscillator.type = type;

            const finalVolume = volume * this.sfxVolume * this.masterVolume;
            gainNode.gain.setValueAtTime(finalVolume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (e) {
            console.error('❌ 音效播放失败:', e);
        }
    }

    /**
     * 播放复杂音效（多音调）
     */
    playComplexSound(notes, duration = 0.1) {
        notes.forEach((note, index) => {
            setTimeout(() => {
                this.playTone(note.freq, note.duration || duration, note.type || 'sine', note.volume || 1);
            }, (note.delay || 0) + index * 50);
        });
    }

    // ========== 潜水场景音效 ==========

    /**
     * 鱼叉发射音效
     */
    playHarpoonShoot() {
        this.playComplexSound([
            { freq: 800, duration: 0.05, type: 'square', volume: 0.6 },
            { freq: 400, duration: 0.1, type: 'square', volume: 0.4, delay: 50 }
        ]);
    }

    /**
     * 捕获鱼类音效
     */
    playCatchFish(rarity = 'common') {
        const rarityFreqs = {
            'common': [523, 659, 784],      // C-E-G 大三和弦
            'uncommon': [659, 784, 988],    // E-G-B
            'rare': [784, 988, 1175],       // G-B-D
            'epic': [988, 1175, 1397]       // B-D-F#
        };

        const freqs = rarityFreqs[rarity] || rarityFreqs['common'];
        freqs.forEach((freq, i) => {
            setTimeout(() => {
                this.playTone(freq, 0.15, 'sine', 0.5);
            }, i * 60);
        });
    }

    /**
     * 氧气警告音效
     */
    playOxygenWarning() {
        this.playTone(880, 0.2, 'square', 0.7);
        setTimeout(() => this.playTone(880, 0.2, 'square', 0.7), 400);
    }

    /**
     * 捡到宝箱音效
     */
    playTreasureOpen() {
        const notes = [
            { freq: 523, duration: 0.1, volume: 0.6 },
            { freq: 659, duration: 0.1, volume: 0.6, delay: 80 },
            { freq: 784, duration: 0.15, volume: 0.7, delay: 160 },
            { freq: 1047, duration: 0.3, volume: 0.8, delay: 260 }
        ];
        this.playComplexSound(notes);
    }

    /**
     * 升级音效
     */
    playUpgrade() {
        const notes = [
            { freq: 523, duration: 0.08 },
            { freq: 659, duration: 0.08, delay: 60 },
            { freq: 784, duration: 0.08, delay: 120 },
            { freq: 1047, duration: 0.25, delay: 180 },
            { freq: 1319, duration: 0.3, volume: 0.9, delay: 240 }
        ];
        this.playComplexSound(notes);
    }

    /**
     * UI点击音效
     */
    playClick() {
        this.playTone(800, 0.05, 'square', 0.4);
    }

    /**
     * 错误/失败音效
     */
    playError() {
        this.playTone(200, 0.3, 'sawtooth', 0.5);
    }

    // ========== 钓鱼场景音效 ==========

    /**
     * 抛竿音效
     */
    playCastRod() {
        this.playComplexSound([
            { freq: 300, duration: 0.1, type: 'sine', volume: 0.5 },
            { freq: 200, duration: 0.15, type: 'sine', volume: 0.6, delay: 100 }
        ]);
    }

    /**
     * 鱼上钩音效
     */
    playFishHooked() {
        this.playComplexSound([
            { freq: 600, duration: 0.1, type: 'square', volume: 0.6 },
            { freq: 800, duration: 0.1, type: 'square', volume: 0.7, delay: 80 },
            { freq: 1000, duration: 0.15, type: 'square', volume: 0.8, delay: 160 }
        ]);
    }

    /**
     * 收杆音效
     */
    playReeling() {
        this.playTone(400, 0.08, 'square', 0.3);
    }

    /**
     * 钓鱼成功音效
     */
    playFishingSuccess() {
        const notes = [
            { freq: 659, duration: 0.12 },
            { freq: 784, duration: 0.12, delay: 100 },
            { freq: 988, duration: 0.25, delay: 200 }
        ];
        this.playComplexSound(notes);
    }

    /**
     * 脱钩音效
     */
    playLineBreak() {
        this.playTone(150, 0.4, 'sawtooth', 0.6);
    }

    // ========== 背景音乐控制 ==========

    /**
     * 播放背景音乐循环
     * 使用简单的音调序列创建氛围感
     */
    playBGM(scene = 'menu') {
        if (this.isMuted) return;

        // 停止当前BGM
        this.stopBGM();

        this.currentBgm = scene;

        // 不同场景使用不同的背景音乐模式
        const bgmPatterns = {
            'menu': this.createMenuBGM.bind(this),
            'diving': this.createDivingBGM.bind(this),
            'fishing': this.createFishingBGM.bind(this),
            'shop': this.createShopBGM.bind(this)
        };

        if (bgmPatterns[scene]) {
            this.bgmInterval = bgmPatterns[scene]();
        }
    }

    createMenuBGM() {
        // 轻松欢快的旋律
        const melody = [523, 587, 659, 587, 523, 659, 784, 659];
        let index = 0;

        return setInterval(() => {
            if (!this.isMuted) {
                this.playTone(melody[index], 0.4, 'sine', 0.5 * this.bgmVolume);
                index = (index + 1) % melody.length;
            }
        }, 500);
    }

    createDivingBGM() {
        // 神秘的水下氛围
        const bass = [220, 233, 246, 233];
        let index = 0;

        return setInterval(() => {
            if (!this.isMuted) {
                // 低音
                this.playTone(bass[index], 0.8, 'sine', 0.2 * this.bgmVolume);
                // 泡泡音效
                setTimeout(() => {
                    this.playTone(bass[index] * 2 + Math.random() * 100, 0.2, 'sine', 0.1 * this.bgmVolume);
                }, 200);
                index = (index + 1) % bass.length;
            }
        }, 1000);
    }

    createFishingBGM() {
        // 平静的海边氛围
        const melody = [392, 440, 392, 349, 329, 349];
        let index = 0;

        return setInterval(() => {
            if (!this.isMuted) {
                this.playTone(melody[index], 0.6, 'sine', 0.12 * this.bgmVolume);
                index = (index + 1) % melody.length;
            }
        }, 700);
    }

    createShopBGM() {
        // 繁忙的商店氛围
        const melody = [659, 698, 784, 659, 587, 659];
        let index = 0;

        return setInterval(() => {
            if (!this.isMuted) {
                this.playTone(melody[index], 0.3, 'triangle', 0.15 * this.bgmVolume);
                index = (index + 1) % melody.length;
            }
        }, 400);
    }

    /**
     * 停止背景音乐
     */
    stopBGM() {
        if (this.bgmInterval) {
            clearInterval(this.bgmInterval);
            this.bgmInterval = null;
        }
        this.currentBgm = null;
    }

    // ========== 音量控制 ==========

    /**
     * 设置主音量
     */
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }

    /**
     * 设置BGM音量
     */
    setBGMVolume(volume) {
        this.bgmVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }

    /**
     * 设置音效音量
     */
    setSFXVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }

    /**
     * 切换静音
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        if (this.isMuted) {
            this.stopBGM();
        } else if (this.currentBgm) {
            this.playBGM(this.currentBgm);
        }
        this.saveSettings();
        return this.isMuted;
    }

    /**
     * 保存音频设置到localStorage
     */
    saveSettings() {
        const settings = {
            masterVolume: this.masterVolume,
            bgmVolume: this.bgmVolume,
            sfxVolume: this.sfxVolume,
            isMuted: this.isMuted
        };
        localStorage.setItem('audioSettings', JSON.stringify(settings));
    }
}

// 创建全局音频管理器实例
window.audioManager = new AudioManager();
