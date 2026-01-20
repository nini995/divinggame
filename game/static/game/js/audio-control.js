/**
 * 音频控制面板 - 添加到游戏中的音量控制UI
 * 已禁用 - 音量已设为最大值，不需要用户控制
 */

// 不再创建音频控制面板 - 音量已全部拉满
function createAudioControlPanel() {
    // 控制面板已禁用
    return;

    /* 原控制面板代码已禁用
    // 检查是否已存在
    if (document.getElementById('audio-control-panel')) return;

    const panel = document.createElement('div');
    ...
    */
}

function setupAudioControlEvents() {
    // 已禁用
    return;
}

// 不再自动创建控制面板
/*
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createAudioControlPanel);
} else {
    createAudioControlPanel();
}
*/
