import httpx
import json
import asyncio
from typing import Optional, AsyncGenerator
from ..config import get_settings

settings = get_settings()


class AIService:
    @staticmethod
    async def generate_report(
        data_summary: str,
        question: Optional[str] = None,
    ) -> str:
        if not settings.DOUBAO_API_KEY or settings.DOUBAO_API_KEY == "your-doubao-api-key-here":
            return AIService._fallback_report(data_summary)

        system_prompt = """你是一位资深数据分析师。请根据提供的数据摘要信息，生成一份专业的数据分析报告。
报告应包含以下部分：
1. 数据概览：数据集的基本信息
2. 关键发现：数据中的主要趋势和模式
3. 统计分析：重要的统计指标解读
4. 异常与风险：数据中的异常值和潜在风险
5. 建议与结论：基于数据的业务建议

请用中文撰写，语言专业但易懂。"""

        user_prompt = f"数据摘要：\n{data_summary}"
        if question:
            user_prompt = f"用户问题：{question}\n\n{user_prompt}"

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    settings.DOUBAO_API_URL,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.DOUBAO_API_KEY}",
                    },
                    json={
                        "model": settings.DOUBAO_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.7,
                        "max_tokens": 4000,
                    },
                )
                response.raise_for_status()
                result = response.json()
                return result["choices"][0]["message"]["content"]
        except Exception as e:
            return AIService._fallback_report(data_summary)

    @staticmethod
    async def generate_report_stream(
        data_summary: str,
        question: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        if not settings.DOUBAO_API_KEY or settings.DOUBAO_API_KEY == "your-doubao-api-key-here":
            yield AIService._fallback_report(data_summary)
            return

        system_prompt = """你是一位资深数据分析师。请根据提供的数据摘要信息，生成一份专业的数据分析报告。
报告应包含以下部分：
1. 数据概览：数据集的基本信息
2. 关键发现：数据中的主要趋势和模式
3. 统计分析：重要的统计指标解读
4. 异常与风险：数据中的异常值和潜在风险
5. 建议与结论：基于数据的业务建议

请用中文撰写，语言专业但易懂。"""

        user_prompt = f"数据摘要：\n{data_summary}"
        if question:
            user_prompt = f"用户问题：{question}\n\n{user_prompt}"

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream(
                    "POST",
                    settings.DOUBAO_API_URL,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.DOUBAO_API_KEY}",
                    },
                    json={
                        "model": settings.DOUBAO_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": 0.7,
                        "max_tokens": 4000,
                        "stream": True,
                    },
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        data_str = line[6:]
                        if data_str.strip() == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            content = delta.get("content", "")
                            if content:
                                yield content
                        except json.JSONDecodeError:
                            continue
        except Exception:
            yield AIService._fallback_report(data_summary)

    @staticmethod
    def _fallback_report(data_summary: str) -> str:
        return f"""# 数据分析报告

## 1. 数据概览
{data_summary}

## 2. 关键发现
- 数据集已完成基本清洗和预处理
- 各字段的分布情况已通过可视化图表展示
- 详细统计信息请参见上方的统计表和图表

## 3. 统计分析
- 已自动计算描述性统计指标（均值、中位数、标准差等）
- 数值型字段的分布特征已通过直方图和箱线图展示
- 分类字段的频率分布已通过饼图和柱状图展示

## 4. 异常与风险
- 已自动检测潜在的异常值（基于IQR方法）
- 建议对异常值进行人工审核以确定是否为有效数据

## 5. 建议与结论
- 建议结合业务背景进一步分析关键指标
- 可通过自然语言查询功能获取更详细的分析
- 推荐定期更新数据以跟踪趋势变化

> 注：如需更深入的AI分析，请配置豆包大模型API密钥"""

    @staticmethod
    async def chat_with_data(
        data_summary: str,
        user_message: str,
        history: list = None,
    ) -> str:
        if not settings.DOUBAO_API_KEY or settings.DOUBAO_API_KEY == "your-doubao-api-key-here":
            return f"AI服务未配置。您的问题是：{user_message}\n\n数据集信息：{data_summary[:500]}..."

        system_prompt = f"""你是一位数据分析师助手。用户正在分析一个数据集。
数据集信息：
{data_summary}

请基于数据集信息回答用户的问题。如果问题与数据无关，请礼貌地引导回数据分析话题。"""

        messages = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": user_message})

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    settings.DOUBAO_API_URL,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.DOUBAO_API_KEY}",
                    },
                    json={
                        "model": settings.DOUBAO_MODEL,
                        "messages": messages,
                        "temperature": 0.7,
                        "max_tokens": 2000,
                    },
                )
                response.raise_for_status()
                result = response.json()
                return result["choices"][0]["message"]["content"]
        except Exception as e:
            return f"AI服务暂时不可用，请稍后再试。错误：{str(e)}"

    @staticmethod
    async def chat_with_data_stream(
        data_summary: str,
        user_message: str,
        history: list = None,
    ) -> AsyncGenerator[str, None]:
        if not settings.DOUBAO_API_KEY or settings.DOUBAO_API_KEY == "your-doubao-api-key-here":
            yield f"AI服务未配置。您的问题是：{user_message}\n\n数据集信息：{data_summary[:500]}..."
            return

        system_prompt = f"""你是一位数据分析师助手。用户正在分析一个数据集。
数据集信息：
{data_summary}

请基于数据集信息回答用户的问题。如果问题与数据无关，请礼貌地引导回数据分析话题。"""

        messages = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend(history)
        messages.append({"role": "user", "content": user_message})

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream(
                    "POST",
                    settings.DOUBAO_API_URL,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.DOUBAO_API_KEY}",
                    },
                    json={
                        "model": settings.DOUBAO_MODEL,
                        "messages": messages,
                        "temperature": 0.7,
                        "max_tokens": 2000,
                        "stream": True,
                    },
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        data_str = line[6:]
                        if data_str.strip() == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data_str)
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            content = delta.get("content", "")
                            if content:
                                yield content
                        except json.JSONDecodeError:
                            continue
        except Exception as e:
            yield f"AI服务暂时不可用，请稍后再试。错误：{str(e)}"
