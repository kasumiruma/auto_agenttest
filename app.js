const menuItems = document.querySelectorAll(".menu-item");
const viewPanels = document.querySelectorAll(".view");

const openTaskModalBtn = document.getElementById("openTaskModalBtn");
const closeTaskModalBtn = document.getElementById("closeTaskModalBtn");
const cancelTaskBtn = document.getElementById("cancelTaskBtn");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");
const importBtn = document.getElementById("importBtn");

const taskTableBody = document.getElementById("taskTableBody");
const statTotal = document.getElementById("statTotal");
const statTodoTopic = document.getElementById("statTodoTopic");
const statProducing = document.getElementById("statProducing");
const statDone = document.getElementById("statDone");

const topicTaskSelect = document.getElementById("topicTaskSelect");
const topicDirectionInput = document.getElementById("topicDirectionInput");
const autoSaveTopicCheckbox = document.getElementById("autoSaveTopicCheckbox");
const generateTopicsBtn = document.getElementById("generateTopicsBtn");
const topicDraftList = document.getElementById("topicDraftList");
const topicResultList = document.getElementById("topicResultList");

const contentTopicSelect = document.getElementById("contentTopicSelect");
const contentTypeInput = document.getElementById("contentTypeInput");
const toneInput = document.getElementById("toneInput");
const generateContentBtn = document.getElementById("generateContentBtn");
const generatedCopy = document.getElementById("generatedCopy");
const generatedImageList = document.getElementById("generatedImageList");
const generatedVideoList = document.getElementById("generatedVideoList");
const generatedAssetList = document.getElementById("generatedAssetList");

const reviewQueue = document.getElementById("reviewQueue");
const reviewComment = document.getElementById("reviewComment");
const approveBtn = document.getElementById("approveBtn");
const rejectBtn = document.getElementById("rejectBtn");

const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const defaultPlatformSetting = document.getElementById("defaultPlatformSetting");
const reviewThresholdSetting = document.getElementById("reviewThresholdSetting");
const publishWindowSetting = document.getElementById("publishWindowSetting");
const settingsStatus = document.getElementById("settingsStatus");

const TASK_STATUS = {
  TODO_TOPIC: "待选题",
  TOPICING: "选题中",
  TODO_CONTENT: "待生成",
  CONTENTING: "生成中",
  REVIEWING: "待审核",
  DONE: "已发布",
};

const tasks = [];
const topicDrafts = [];
const savedTopics = [];
let selectedReviewTaskId = null;

function switchView(viewName) {
  menuItems.forEach((item) => item.classList.toggle("active", item.dataset.view === viewName));
  viewPanels.forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === viewName));
}

menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    if (item.dataset.view) switchView(item.dataset.view);
  });
});

function getStatusClass(status) {
  if (status === TASK_STATUS.TODO_TOPIC) return "todo";
  if (status === TASK_STATUS.TOPICING) return "topic";
  if (status === TASK_STATUS.TODO_CONTENT || status === TASK_STATUS.CONTENTING) return "content";
  if (status === TASK_STATUS.REVIEWING) return "review";
  return "done";
}

function refreshStats() {
  const total = tasks.length;
  const todoTopic = tasks.filter((t) => t.status === TASK_STATUS.TODO_TOPIC || t.status === TASK_STATUS.TOPICING).length;
  const producing = tasks.filter((t) => t.status === TASK_STATUS.TODO_CONTENT || t.status === TASK_STATUS.CONTENTING).length;
  const review = tasks.filter((t) => t.status === TASK_STATUS.REVIEWING).length;
  const done = tasks.filter((t) => t.status === TASK_STATUS.DONE).length;

  if (statTotal) statTotal.textContent = String(total);
  if (statTodoTopic) statTodoTopic.textContent = String(todoTopic);
  if (statProducing) statProducing.textContent = String(producing);
  if (statDone) statDone.textContent = `${review} / ${done}`;
}

function renderTaskTable() {
  if (!taskTableBody) return;
  taskTableBody.innerHTML = "";
  if (!tasks.length) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="7">暂无任务，请先新建任务。</td>';
    taskTableBody.appendChild(row);
    return;
  }

  tasks.forEach((task) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${task.name}</td>
      <td>${task.audience}</td>
      <td>${task.platform}</td>
      <td>${task.contentType}</td>
      <td><span class="status-chip ${getStatusClass(task.status)}">${task.status}</span></td>
      <td>${task.autoRun ? "是" : "否"}</td>
      <td>${task.deadline}</td>
    `;
    taskTableBody.appendChild(tr);
  });
}

function refreshTaskSelects() {
  const previousTopicTask = topicTaskSelect?.value || "";
  if (topicTaskSelect) {
    topicTaskSelect.innerHTML = '<option value="">请选择任务</option>';
    tasks.forEach((task) => {
      if (task.status === TASK_STATUS.TODO_TOPIC || task.status === TASK_STATUS.TOPICING) {
        const opt = document.createElement("option");
        opt.value = task.id;
        opt.textContent = `${task.name}（${task.status}）`;
        topicTaskSelect.appendChild(opt);
      }
    });
    if ([...topicTaskSelect.options].some((o) => o.value === previousTopicTask)) {
      topicTaskSelect.value = previousTopicTask;
    }
  }

  const previousContentTopic = contentTopicSelect?.value || "";
  if (contentTopicSelect) {
    contentTopicSelect.innerHTML = '<option value="">请选择选题</option>';
    savedTopics.forEach((topic) => {
      const opt = document.createElement("option");
      opt.value = topic.id;
      opt.textContent = `${topic.title}（${topic.taskName}）`;
      contentTopicSelect.appendChild(opt);
    });
    if ([...contentTopicSelect.options].some((o) => o.value === previousContentTopic)) {
      contentTopicSelect.value = previousContentTopic;
    }
  }
}

function renderTopicDrafts() {
  if (!topicDraftList) return;
  topicDraftList.innerHTML = "";
  if (!topicDrafts.length) {
    const li = document.createElement("li");
    li.textContent = "暂无候选选题。";
    topicDraftList.appendChild(li);
    return;
  }

  topicDrafts.forEach((draft) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="title">${draft.title}</span>
      <p>所属任务：${draft.taskName}</p>
      <div class="inline-actions">
        <button class="btn small save-draft-btn" data-id="${draft.id}">保存选题</button>
        <button class="btn small ghost delete-draft-btn" data-id="${draft.id}">删除</button>
      </div>
    `;
    topicDraftList.appendChild(li);
  });
}

function renderSavedTopics() {
  if (!topicResultList) return;
  topicResultList.innerHTML = "";
  if (!savedTopics.length) {
    const li = document.createElement("li");
    li.textContent = "暂无已保存选题。";
    topicResultList.appendChild(li);
    return;
  }

  savedTopics.forEach((topic) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="title">${topic.title}</span>
      <p>任务：${topic.taskName}</p>
      <div class="inline-actions">
        <button class="btn small ghost delete-topic-btn" data-id="${topic.id}">删除选题</button>
      </div>
    `;
    topicResultList.appendChild(li);
  });
}

function renderReviewQueue() {
  if (!reviewQueue) return;
  reviewQueue.innerHTML = "";
  const reviewTasks = tasks.filter((task) => task.status === TASK_STATUS.REVIEWING);
  if (!reviewTasks.length) {
    const li = document.createElement("li");
    li.textContent = "暂无待审核任务。";
    reviewQueue.appendChild(li);
    return;
  }

  if (!selectedReviewTaskId || !reviewTasks.some((t) => t.id === selectedReviewTaskId)) {
    selectedReviewTaskId = reviewTasks[0].id;
  }

  reviewTasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.id === selectedReviewTaskId) li.classList.add("active");
    li.innerHTML = `<span class="review-title">${task.name}</span><span>当前状态：${task.status}</span>`;
    li.addEventListener("click", () => {
      selectedReviewTaskId = task.id;
      renderReviewQueue();
    });
    reviewQueue.appendChild(li);
  });
}

function refreshAllViews() {
  refreshStats();
  renderTaskTable();
  refreshTaskSelects();
  renderTopicDrafts();
  renderSavedTopics();
  renderReviewQueue();
}

function openTaskModal() {
  taskModal?.classList.add("show");
}

function closeTaskModal() {
  taskModal?.classList.remove("show");
}

openTaskModalBtn?.addEventListener("click", openTaskModal);
closeTaskModalBtn?.addEventListener("click", closeTaskModal);
cancelTaskBtn?.addEventListener("click", closeTaskModal);
taskModal?.addEventListener("click", (event) => {
  if (event.target === taskModal) closeTaskModal();
});

taskForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const task = {
    id: `T${Date.now()}`,
    name: document.getElementById("taskNameInput").value.trim(),
    goal: document.getElementById("taskGoalInput").value.trim(),
    audience: document.getElementById("taskAudienceInput").value.trim(),
    platform: document.getElementById("taskPlatformInput").value,
    contentType: document.getElementById("taskContentTypeInput").value,
    deadline: document.getElementById("taskDeadlineInput").value,
    priority: document.getElementById("taskPriorityInput").value,
    reviewRule: document.getElementById("taskReviewRuleInput").value.trim(),
    autoRun: document.getElementById("taskAutoRunInput").checked,
    status: TASK_STATUS.TODO_TOPIC,
  };

  if (!task.name || !task.goal || !task.audience || !task.deadline) {
    alert("请填写完整任务信息");
    return;
  }

  if (task.autoRun) {
    task.status = TASK_STATUS.TOPICING;
  }

  tasks.unshift(task);
  taskForm.reset();
  closeTaskModal();
  refreshAllViews();
  if (task.autoRun) {
    switchView("topic");
    if (topicTaskSelect) topicTaskSelect.value = task.id;
  }
});

importBtn?.addEventListener("click", () => {
  tasks.unshift({
    id: `T${Date.now()}`,
    name: "导入示例任务：周更短视频计划",
    goal: "提升账号互动率",
    audience: "AI初学者",
    platform: "抖音",
    contentType: "文案+图片+视频",
    deadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    priority: "中",
    reviewRule: "合规分 >= 85，口语化风格",
    autoRun: true,
    status: TASK_STATUS.TOPICING,
  });
  refreshAllViews();
});

generateTopicsBtn?.addEventListener("click", () => {
  const taskId = topicTaskSelect?.value;
  const direction = topicDirectionInput?.value.trim() || "高互动增长";
  const autoSave = autoSaveTopicCheckbox?.checked;
  if (!taskId) {
    alert("请先选择任务");
    return;
  }

  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  const items = [
    `${task.audience}在${task.platform}用${direction}实现快速起量`,
    `${task.goal}导向：3个可复制的${task.contentType}选题策略`,
    `从0到1：${task.audience}的${task.platform}增长选题模板`,
  ];

  items.forEach((title) => {
    const draft = {
      id: `D${Date.now()}${Math.random().toString(16).slice(2, 6)}`,
      taskId: task.id,
      taskName: task.name,
      title,
    };
    if (autoSave) {
      savedTopics.unshift({ ...draft, id: `S${Date.now()}${Math.random().toString(16).slice(2, 6)}` });
    } else {
      topicDrafts.unshift(draft);
    }
  });

  task.status = TASK_STATUS.TODO_CONTENT;
  refreshAllViews();
});

topicDraftList?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const id = target.dataset.id;
  if (!id) return;

  if (target.classList.contains("save-draft-btn")) {
    const index = topicDrafts.findIndex((item) => item.id === id);
    if (index < 0) return;
    const draft = topicDrafts[index];
    const confirmed = window.confirm("确认保存该选题到选题列表吗？");
    if (!confirmed) return;
    topicDrafts.splice(index, 1);
    savedTopics.unshift({ ...draft, id: `S${Date.now()}` });
    refreshAllViews();
  }

  if (target.classList.contains("delete-draft-btn")) {
    const index = topicDrafts.findIndex((item) => item.id === id);
    if (index < 0) return;
    const confirmed = window.confirm("确认删除该候选选题吗？");
    if (!confirmed) return;
    topicDrafts.splice(index, 1);
    refreshAllViews();
  }
});

topicResultList?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.classList.contains("delete-topic-btn")) return;
  const id = target.dataset.id;
  const index = savedTopics.findIndex((item) => item.id === id);
  if (index < 0) return;
  const confirmed = window.confirm("确认删除该已保存选题吗？");
  if (!confirmed) return;
  savedTopics.splice(index, 1);
  refreshAllViews();
});

function renderImageOutputs(topicTitle, tone) {
  if (!generatedImageList) return;
  generatedImageList.innerHTML = "";
  ["creative-1", "creative-2"].forEach((seed, idx) => {
    const card = document.createElement("article");
    card.className = "media-card";
    card.innerHTML = `
      <img src="https://picsum.photos/seed/${seed}-${Date.now() + idx}/360/180" alt="图片预览" />
      <p>${topicTitle} 图片方案 ${idx + 1}（${tone}）</p>
    `;
    generatedImageList.appendChild(card);
  });
}

function renderVideoOutputs(topicTitle, tone) {
  if (!generatedVideoList) return;
  generatedVideoList.innerHTML = "";
  const lines = [
    `视频脚本：${topicTitle}，语气 ${tone}，建议时长 45 秒`,
    "分镜 1（0-6秒）：痛点提问 + 结果预告",
    "分镜 2（7-30秒）：步骤拆解 + 操作示例",
    "分镜 3（31-45秒）：总结与行动号召",
  ];
  lines.forEach((line, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="title">视频内容 ${idx + 1}</span>${line}`;
    generatedVideoList.appendChild(li);
  });
}

function getToneVocabulary(tone) {
  if (tone.includes("轻松")) {
    return { opener: "你可能也有这个烦恼", style: "口语化、短句", cta: "先做第一步，马上试试看" };
  }
  if (tone.includes("强行动")) {
    return { opener: "如果你想尽快拿到结果", style: "行动导向、节奏快", cta: "现在就执行，今天产出第一版" };
  }
  return { opener: "在这个阶段最常见的问题是", style: "结构清晰、可信", cta: "按以下步骤执行，并记录数据变化" };
}

function getPlatformTips(platform) {
  if (platform.includes("小红书")) {
    return {
      intro: "开头3行先给结果，再给方法，提升停留率。",
      hashtags: "#AI创作 #效率工具 #内容运营",
    };
  }
  if (platform.includes("B站")) {
    return {
      intro: "前20秒先讲痛点，再给完整方法路径。",
      hashtags: "#AI教程 #自媒体运营 #内容方法论",
    };
  }
  if (platform.includes("视频号")) {
    return {
      intro: "开头直接抛结论，配合字幕与关键步骤提示。",
      hashtags: "#私域增长 #AI提效 #视频号运营",
    };
  }
  return {
    intro: "前3秒给钩子问题，中段给可执行步骤，结尾做转化引导。",
    hashtags: "#AI内容 #短视频运营 #涨粉",
  };
}

function buildRealisticCopy(task, topic, tone, contentType) {
  const tonePack = getToneVocabulary(tone);
  const platformPack = getPlatformTips(task.platform);
  return `【内容任务】
任务名称：${task.name}
任务目标：${task.goal}
目标人群：${task.audience}
平台：${task.platform}
内容形式：${contentType}

【选题标题】
${topic.title}

【成稿文案（可直接发布/口播）】
${tonePack.opener}：很多${task.audience}在做${task.platform}内容时，最大的卡点不是没有想法，而是没有可复用的执行框架。

今天给你一个能直接落地的三步法，围绕“${topic.title}”展开：
第一步：先明确这条内容只解决一个具体问题，目标是服务“${task.goal}”。
第二步：把方法拆成3个动作，每个动作都能在10分钟内完成，避免空泛表达。
第三步：输出时用“问题 -> 方法 -> 示例 -> 结论”的结构，让用户快速理解并愿意保存/转发。

示例表达（可替换成你的业务场景）：
“我把选题和脚本拆成固定模板后，单条内容产出时间从2小时降到40分钟，互动率也更稳定。”

结尾行动引导：
${tonePack.cta}。如果你愿意，我下一条就按这个模板，继续拆“标题怎么写、开头怎么讲、结尾怎么转化”。

【平台发布建议】
${platformPack.intro}
建议风格：${tonePack.style}
标签建议：${platformPack.hashtags}`;
}

generateContentBtn?.addEventListener("click", () => {
  const topicId = contentTopicSelect?.value;
  const tone = toneInput?.value || "专业可信";
  if (!topicId) {
    alert("请先选择一个已保存选题");
    return;
  }

  const topic = savedTopics.find((item) => item.id === topicId);
  if (!topic) return;
  const task = tasks.find((item) => item.id === topic.taskId);
  if (!task) return;

  const contentType = contentTypeInput?.value || task.contentType;
  const needCopy = contentType.includes("文案");
  const needImage = contentType.includes("图片");
  const needVideo = contentType.includes("视频");

  if (generatedCopy) {
    generatedCopy.value = needCopy
      ? buildRealisticCopy(task, topic, tone, contentType)
      : "当前形式未包含文案。";
  }

  if (needImage) {
    renderImageOutputs(topic.title, tone);
  } else if (generatedImageList) {
    generatedImageList.innerHTML = "<p>当前形式未包含图片。</p>";
  }

  if (needVideo) {
    renderVideoOutputs(topic.title, tone);
  } else if (generatedVideoList) {
    generatedVideoList.innerHTML = "<li>当前形式未包含视频。</li>";
  }

  if (generatedAssetList) {
    generatedAssetList.innerHTML = "";
    [
      `任务：${task.name}`,
      `选题：${topic.title}`,
      `内容形式：${contentType}`,
      `输出：${needCopy ? "文案" : "-"} ${needImage ? "图片" : "-"} ${needVideo ? "视频" : "-"}`,
    ].forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      generatedAssetList.appendChild(li);
    });
  }

  task.status = TASK_STATUS.REVIEWING;
  selectedReviewTaskId = task.id;
  refreshAllViews();
});

function applyReviewDecision(approved) {
  const task = tasks.find((item) => item.id === selectedReviewTaskId);
  if (!task) {
    alert("请先选择待审核任务");
    return;
  }
  const note = reviewComment?.value.trim() || "无备注";
  task.reviewNote = note;
  task.status = approved ? TASK_STATUS.DONE : TASK_STATUS.TODO_CONTENT;
  if (reviewComment) reviewComment.value = "";
  refreshAllViews();
}

approveBtn?.addEventListener("click", () => applyReviewDecision(true));
rejectBtn?.addEventListener("click", () => applyReviewDecision(false));

saveSettingsBtn?.addEventListener("click", () => {
  const settings = {
    platform: defaultPlatformSetting?.value || "",
    threshold: reviewThresholdSetting?.value || "",
    publishWindow: publishWindowSetting?.value || "",
  };
  localStorage.setItem("agiSettings", JSON.stringify(settings));
  if (settingsStatus) settingsStatus.textContent = "设置已保存";
});

function loadSettings() {
  const cache = localStorage.getItem("agiSettings");
  if (!cache) return;
  const settings = JSON.parse(cache);
  if (settings.platform && defaultPlatformSetting) defaultPlatformSetting.value = settings.platform;
  if (settings.threshold && reviewThresholdSetting) reviewThresholdSetting.value = settings.threshold;
  if (settings.publishWindow && publishWindowSetting) publishWindowSetting.value = settings.publishWindow;
  if (settingsStatus) settingsStatus.textContent = "已加载上次保存配置";
}

loadSettings();
refreshAllViews();
