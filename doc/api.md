项目地址: https://github.com/9001/copyparty
## 认证

所有接口通过以下方式之一传密码：

```
Cookie: cppwd=密码        # HTTP
Cookie: cppws=密码        # HTTPS
URL参数: ?pw=密码
Header: PW: 密码
Basic Auth: user:密码
```

---

## 读取接口（GET）

|参数|说明|
|---|---|
|`?ls`|列出目录内容，返回 JSON|
|`?ls&dots`|同上，包含隐藏文件|
|`?ls=t`|列出目录内容，纯文本|
|`?ls=v`|列出目录内容，终端彩色格式|
|`?b`|简化 HTML 列表|
|`?tree=.`|列出 URL 下一级子目录|
|`?tree`|递归列出各级子目录|
|`?tar`|下载 URL 下所有内容为 tar|
|`?zip=utf-8`|下载 URL 下所有内容为 zip|
|`?ups`|显示当前 IP 最近上传记录|
|`?ups&filter=f`|同上，过滤 URL 包含 f 的记录|
|`?mime=foo`|指定返回的 MIME 类型|
|`?v`|渲染 markdown 文件|
|`?txt`|以纯文本返回文件|
|`?txt=iso-8859-1`|指定编码|
|`?th`|返回图片/视频缩略图|
|`?th=opus`|将音频转为 128kbps opus|
|`?th=caf`|同上，iOS 格式|
|`?lt`|列表时用软链接自身时间而非目标时间|

**搜索（POST JSON）：**

```
POST /目录/
Content-Type: application/json
Body: {"q": "关键词"}
```

**批量下载 tar（POST JSON）：**

```
POST /目录/?tar
Body: ["foo", "bar"]
```

---

## 写入接口

**上传文件（PUT）：**

```
PUT /目录/文件名
Body: 二进制数据

PUT /目录/文件名?gz    # 服务端 gzip 压缩后写入
PUT /目录/文件名?xz    # 服务端 xz 压缩后写入
```

**上传文件（multipart POST）：**

```
POST /目录/
act=bput, f=FILE

POST /目录/?j          # 同上，返回 JSON
```

**创建目录：**

```
POST /目录/
act=mkdir, name=foo
```

**删除（单个）：**

```
POST /目录/文件名?delete
```

**删除（批量，POST JSON）：**

```
POST /目录/?delete
Body: ["/foo", "/bar"]
```

**移动/重命名：**

```
POST /目录/文件名?move=/新目录/新文件名
```

**写入 markdown 文档：**

```
POST /目录/文件名
act=tput, body=TEXT
```

**发送消息到服务器日志：**

```
POST /目录/
msg=foo
```

**上传修饰符（header 或 URL 参数）：**

|Header|URL 参数|说明|
|---|---|---|
|`Accept: url`|`want=url`|只返回文件 URL|
|`Rand: 4`|`rand=4`|生成 4 字符随机文件名|
|`Life: 30`|`life=30`|30 秒后自动删除|

---

## 管理接口（需要 admin 权限）

|参数|说明|
|---|---|
|`?reload=cfg`|重载配置文件并重扫 volume|
|`?scan`|重扫 URL 对应的 volume|
|`?stack`|显示所有线程的调用栈|
|`/.cpr/metrics`|Prometheus/Grafana 指标（需启动时加 `--stats`）|

**退出登录：**

```
GET /?pw=x    # 传一个错误密码即可退出
```

---
