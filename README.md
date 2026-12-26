# 酒馆额度悬浮窗

在 SillyTavern 扩展管理中选择安装扩展，粘贴下方仓库地址，安装后刷新。

`https://github.com/sf6428hav-lang/quota-badge`

点右下角齿轮，填写可信的额度服务地址与自己的查询密钥。仅当前标签页会话保存，关闭后重新填写。地址留空并确定可清除。建议 HTTPS 和只读查询密钥。

拖动可移动，轻点刷新。显示已用次数和上限，每分钟自动刷新。插件不包含后端。服务需支持 GET /usage，Bearer 认证，返回 used、limit 和可选的 remaining，跨域时需允许酒馆来源与 Authorization 请求头。
