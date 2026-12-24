import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Text from './theme/FigmaText';
import type { CareerPage } from './Career';

export type AssessmentPage = 'career-milestones' | 'career-milestone-detail' | 'career-progress' | 'assessment-intro' | 'assessment-question' | 'assessment-result';
const tasks=['Cài đặt & kiến trúc Docker','Viết Dockerfile cho ứng dụng','Docker Compose cho dịch vụ','Tạo GitHub Actions workflow','Ôn tập và tự đánh giá'];
const questions=[
 {question:'Trong Dockerfile, FROM thường được dùng để làm gì?',options:['Chọn image nền cho một stage build','Mở cổng mạng cho container','Tạo volume lưu dữ liệu','Khởi động container ngay lập tức'],correct:0,explanation:'FROM khai báo image nền và có thể mở đầu một build stage.'},
 {question:'Mối quan hệ nào mô tả đúng giữa image và container?',options:['Container là một instance được tạo từ image','Image luôn chứa trạng thái runtime','Container là một loại network','Hai khái niệm hoàn toàn giống nhau'],correct:0,explanation:'Image là mẫu; container là instance được tạo từ image.'},
 {question:'Khi cần giữ dữ liệu PostgreSQL qua lần tạo lại container, nên dùng gì?',options:['Docker volume','Build argument','Container label','Port mapping'],correct:0,explanation:'Volume tách dữ liệu khỏi vòng đời container.'},
 {question:'Docker Compose giúp mô tả điều gì trong ứng dụng nhiều dịch vụ?',options:['Các service và cấu hình liên quan','Chỉ mã nguồn của một service','Chứng chỉ TLS cho mọi môi trường','Lịch sử câu lệnh shell'],correct:0,explanation:'Compose khai báo các service và cấu hình liên quan.'},
 {question:'Trong một unit test, assert chủ yếu dùng để làm gì?',options:['Kiểm tra kết quả so với kỳ vọng','Tự động triển khai ứng dụng','Mã hóa dữ liệu đầu vào','Xóa dữ liệu thử nghiệm'],correct:0,explanation:'Assert kiểm tra điều kiện hoặc kết quả mong đợi.'},
];
type Props={page:AssessmentPage;navigate:(page:CareerPage)=>void;assessmentBack:CareerPage;completed:string[];setCompleted:React.Dispatch<React.SetStateAction<string[]>>;answers:Record<number,number>;setAnswers:React.Dispatch<React.SetStateAction<Record<number,number>>>};
function Card({children}:{children:React.ReactNode}){return <View style={s.card}>{children}</View>;}
function Button({title,onPress}:{title:string;onPress:()=>void}){return <Pressable accessibilityRole="button" style={s.button} onPress={onPress}><Text style={s.buttonText}>{title}  →</Text></Pressable>;}
export default function CareerAssessment({page,navigate,assessmentBack,completed,setCompleted,answers,setAnswers}:Props){
 const [index,setIndex]=useState(0);const [confirmed,setConfirmed]=useState(false);
 const taskCount=tasks.filter((_,i)=>completed.includes(`task-${i}`)).length;
 const toggleTask=(i:number)=>setCompleted(old=>{const key=`task-${i}`;const next=old.includes(key)?old.filter(x=>x!==key):[...old,key];const all=tasks.every((_,j)=>next.includes(`task-${j}`));return all?[...new Set([...next,'practice'])]:next.filter(x=>x!=='practice');});
 const score=questions.reduce((total,q,i)=>total+(answers[i]===q.correct?1:0),0);
 const question=questions[index];
 return <>
 {page==='career-milestones'&&<>
  <Text style={s.back} onPress={()=>navigate('career-roadmap')}>‹  Chặng lộ trình</Text>
  <View style={s.hero}><Text style={s.heroTitle}>Container hóa & DevOps</Text><Text style={s.heroText}>Xây dựng nền tảng và thực hành theo các nhiệm vụ minh họa.</Text><View style={s.spread}><Text style={s.heroText}>Tiến độ tự đánh dấu</Text><Text style={s.heroText}>{Math.round(taskCount/tasks.length*100)}% ({taskCount}/{tasks.length})</Text></View><View style={s.track}><View style={[s.fill,{width:`${taskCount/tasks.length*100}%`}]}/></View></View>
  <View style={s.infoBand}><View style={s.infoDot}><Text style={s.infoDotText}>i</Text></View><View style={s.flex}><Text style={s.label}>Nhiệm vụ trong phiên</Text><Text style={s.small}>Bạn tự đánh dấu tiến độ; ứng dụng chưa chấm bài hay xác thực năng lực.</Text></View></View>
  <View style={s.spread}><Text style={s.heading}>Nhiệm vụ & Bài học</Text><Text style={s.small}>{taskCount}/{tasks.length} hoàn thành</Text></View>
  {tasks.map((task,i)=><Card key={task}><View style={s.spread}><View style={s.flex}><Text style={s.label}>{i+1}. {task}</Text><Text style={s.small}>{completed.includes(`task-${i}`)?'Đã tự đánh dấu hoàn thành':'Chưa hoàn thành'}</Text></View><Pressable accessibilityRole="checkbox" accessibilityState={{checked:completed.includes(`task-${i}`)}} accessibilityLabel={'Hoàn thành '+task} onPress={()=>toggleTask(i)} style={[s.checkBox,completed.includes(`task-${i}`)&&s.checkBoxOn]}><Text style={s.checkMark}>{completed.includes(`task-${i}`)?'✓':''}</Text></Pressable></View><Pressable accessibilityRole="button" onPress={()=>{setIndex(i);navigate('career-milestone-detail');}}><Text style={s.link}>Xem chi tiết →</Text></Pressable></Card>)}
  <Button title="Xem tiến độ" onPress={()=>navigate('career-progress')}/><Text style={s.demo}>Nhiệm vụ là nội dung minh họa, trạng thái chỉ lưu trong phiên.</Text>
 </>}
 {page==='career-milestone-detail'&&<>
  <Text style={s.back} onPress={()=>navigate('career-milestones')}>‹  Chi tiết nhiệm vụ</Text>
  <View style={s.hero}><Text style={s.heroTitle}>{tasks[index]}</Text><Text style={s.heroText}>Nhiệm vụ minh họa • Không gửi bài lên máy chủ</Text></View>
  <Card><Text style={s.heading}>Yêu cầu tham khảo</Text><Text style={s.small}>Tìm hiểu nội dung, thực hành trong môi trường của bạn và tự đánh dấu khi hoàn thành.</Text><Pressable accessibilityRole="checkbox" accessibilityState={{checked:completed.includes(`task-${index}`)}} onPress={()=>toggleTask(index)}><Text style={s.link}>{completed.includes(`task-${index}`)?'☑ Đã hoàn thành':'☐ Đánh dấu hoàn thành'}</Text></Pressable></Card>
  <Card><Text style={s.heading}>Bài thực hành</Text><Text style={s.small}>Chức năng nhận bài và kiểm tra tự động chưa được kết nối. Bạn có thể tự thực hành và quay lại cập nhật tiến độ.</Text></Card>
  <Button title="Xem tiến độ" onPress={()=>navigate('career-progress')}/>
 </>}
 {page==='career-progress'&&<>
  <Text style={s.back} onPress={()=>navigate('career-milestones')}>‹  Theo dõi tiến độ</Text>
  <View style={s.hero}><Text style={s.heroTitle}>Tiến độ học tập demo</Text><Text style={s.heroText}>{taskCount}/{tasks.length} nhiệm vụ được bạn đánh dấu</Text></View>
  <View style={s.statsGrid}><View style={s.statCard}><Text style={s.statIcon}>✓</Text><Text style={s.statValue}>{taskCount}</Text><Text style={s.small}>Nhiệm vụ đã tự đánh dấu</Text></View><View style={s.statCard}><Text style={s.statIcon}>◷</Text><Text style={s.statValue}>{tasks.length-taskCount}</Text><Text style={s.small}>Nhiệm vụ còn lại</Text></View></View>
  <Card><Text style={s.heading}>Container hóa & DevOps</Text><View style={s.track}><View style={[s.fill,{width:`${taskCount/tasks.length*100}%`}]}/></View><Text style={s.small}>Tiến độ chỉ phản ánh các lựa chọn trong phiên này, không phải thời gian học hoặc đánh giá đã xác thực.</Text></Card>
  <Button title="Làm bài đánh giá demo" onPress={()=>navigate('assessment-intro')}/>
 </>}
 {page==='assessment-intro'&&<>
  <Text style={s.back} onPress={()=>navigate(assessmentBack)}>‹  Đánh giá kỹ năng</Text>
  <View style={s.assessmentHero}>
   <Text style={s.heroTag}>BÀI TẬP MINH HỌA • DOCKER</Text>
   <Text style={s.heroTitle}>Đánh giá năng lực: Docker cơ bản</Text>
   <Text style={s.heroText}>Tự kiểm tra kiến thức qua các câu hỏi tình huống. Bài đánh giá này chỉ dùng dữ liệu demo.</Text>
  </View>
  <View style={s.infoBand}><View style={s.infoDot}><Text style={s.infoDotText}>i</Text></View><View style={s.flex}><Text style={s.label}>Bài tập tự đánh giá</Text><Text style={s.small}>Câu trả lời và kết quả được giữ trong phiên, không có giám sát AI hay gửi lên máy chủ.</Text></View></View>
  <Text style={s.sectionCaption}>THÔNG SỐ BÀI KIỂM TRA</Text>
  <View style={s.statsGrid}>
   <View style={s.statCard}><Text style={s.statIcon}>?</Text><Text style={s.statValue}>{questions.length} câu</Text><Text style={s.small}>Trắc nghiệm kiến thức cơ bản</Text></View>
   <View style={s.statCard}><Text style={s.statIcon}>i</Text><Text style={s.statValue}>Tự chọn</Text><Text style={s.small}>Không giới hạn thời gian làm bài</Text></View>
  </View>
  <Card><Text style={s.heading}>Kết quả bài tập</Text><Text style={s.small}>Kết quả được tính từ đáp án của bạn, giúp bạn nhận biết nội dung cần ôn tập.</Text><Text style={s.small}>Không cấp chứng chỉ hay tự động cập nhật hồ sơ.</Text></Card>
  <View style={s.warning}><Text style={s.warningTitle}>Lưu ý trước khi bắt đầu</Text><Text style={s.small}>Đây là bài tập thực hành trong phiên. Bạn có thể quay lại để thay đổi câu trả lời.</Text></View>
  <Pressable accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} style={s.consent} onPress={()=>setConfirmed(!confirmed)}><View style={[s.checkBox,confirmed&&s.checkBoxOn]}><Text style={s.checkMark}>{confirmed?'✓':''}</Text></View><Text style={[s.small,s.flex]}>Tôi đã hiểu đây là bài tập demo và sẵn sàng bắt đầu.</Text></Pressable>
  <Button title="Bắt đầu làm bài" onPress={()=>{if(!confirmed){Alert.alert('Xác nhận','Hãy xác nhận trước khi bắt đầu.');return;}setIndex(0);navigate('assessment-question');}}/>
 </>}
 {page==='assessment-question'&&<>
  <Text style={s.back} onPress={()=>index>0?setIndex(index-1):navigate('assessment-intro')}>‹  Câu trước</Text>
  <View style={s.questionProgress}><View style={s.track}><View style={[s.fill,{width:`${(index+1)/questions.length*100}%`}]}/></View><View style={s.spread}><Text style={s.small}>Tiến độ bài đánh giá</Text><Text style={s.progressValue}>{Math.round((index+1)/questions.length*100)}% hoàn thành</Text></View></View>
  <View style={s.chips}><Text style={s.chip}>Docker • Kiến thức cơ bản</Text><Text style={s.chipGreen}>BÀI TẬP DEMO</Text></View>
  <View style={s.questionCard}><View style={s.questionRow}><View style={s.numberBadge}><Text style={s.numberText}>Q{index+1}</Text></View><Text style={[s.questionTitle,s.flex]}>{question.question}</Text></View><View style={s.questionHint}><Text style={s.small}>Chọn một đáp án phù hợp nhất. Bạn có thể quay lại để chỉnh sửa.</Text></View></View>
  {question.options.map((option,i)=><Pressable accessibilityRole="radio" accessibilityState={{checked:answers[index]===i}} key={option} onPress={()=>setAnswers(old=>({...old,[index]:i}))} style={[s.answerOption,answers[index]===i&&s.selected]}><View style={[s.answerLetter,answers[index]===i&&s.answerLetterSelected]}><Text style={[s.answerLetterText,answers[index]===i&&s.answerLetterTextSelected]}>{String.fromCharCode(65+i)}</Text></View><Text style={[s.answerText,s.flex]}>{option}</Text><View style={[s.radio,answers[index]===i&&s.radioSelected]}>{answers[index]===i&&<Text style={s.radioTick}>✓</Text>}</View></Pressable>)}
  <Text style={s.savedNotice}>Câu trả lời được giữ trong phiên khi quay lại.</Text>
  <View style={s.actionRow}><Pressable accessibilityRole="button" style={s.previousButton} onPress={()=>index>0?setIndex(index-1):navigate('assessment-intro')}><Text style={s.previousText}>←  Câu trước</Text></Pressable><Pressable accessibilityRole="button" style={s.nextButton} onPress={()=>{if(answers[index]===undefined){Alert.alert('Chưa chọn đáp án','Vui lòng chọn một đáp án.');return;}if(index===questions.length-1)navigate('assessment-result');else setIndex(index+1);}}><Text style={s.buttonText}>{index===questions.length-1?'Xem kết quả':'Câu tiếp theo'}  →</Text></Pressable></View>
 </>}
 {page==='assessment-result'&&<>
  <Text style={s.back} onPress={()=>{setIndex(questions.length-1);navigate('assessment-question');}}>‹  Xem lại bài</Text>
  <View style={s.resultCard}><View style={s.resultRing}><Text style={s.resultNumber}>{score}/{questions.length}</Text><Text style={s.resultCaption}>CÂU ĐÚNG</Text></View><Text style={s.resultHeading}>Kết quả tự đánh giá</Text><Text style={s.resultDescription}>Kết quả được tính từ các đáp án bạn đã chọn trong bài tập demo.</Text><View style={s.resultNotice}><Text style={s.small}>Kết quả chỉ lưu trong phiên, không cấp chứng chỉ hoặc cập nhật hồ sơ trên máy chủ.</Text></View></View>
  <Card><Text style={s.heading}>Tổng quan bài làm</Text><View style={s.spread}><Text style={s.small}>Tỷ lệ câu trả lời đúng</Text><Text style={s.progressValue}>{Math.round(score/questions.length*100)}%</Text></View><View style={s.track}><View style={[s.fill,{width:`${score/questions.length*100}%`}]}/></View></Card>
  <Text style={s.heading}>Chi tiết đáp án</Text>
  {questions.map((q,i)=><Card key={q.question}><View style={s.spread}><Text style={[s.label,s.flex]}>{i+1}. {q.question}</Text><Text style={answers[i]===q.correct?s.correct:s.incorrect}>{answers[i]===undefined?'Chưa trả lời':answers[i]===q.correct?'Đúng':'Chưa đúng'}</Text></View><Text style={s.small}>{q.explanation}</Text></Card>)}
  <Button title="Quay lại tiến độ" onPress={()=>navigate('career-progress')}/>
 </>}

 </>;
}
const s=StyleSheet.create({card:{backgroundColor:'white',borderRadius:12,padding:16,gap:9},hero:{backgroundColor:'#153b65',borderRadius:12,padding:18,gap:8},heroTitle:{fontSize:19,fontWeight:'700',color:'white'},heroText:{fontSize:12,lineHeight:18,color:'#d4e3ff'},heading:{fontSize:17,fontWeight:'700',color:'#002549'},label:{fontSize:14,lineHeight:20,fontWeight:'600',color:'#002549'},small:{fontSize:12,lineHeight:19,color:'#43474f'},demo:{fontSize:11,lineHeight:16,color:'#73777f'},link:{fontSize:13,fontWeight:'700',color:'#0051d5'},back:{fontSize:20,fontWeight:'700',color:'#002549'},caption:{fontSize:12,color:'#0051d5',fontWeight:'700'},button:{height:48,backgroundColor:'#0051d5',borderRadius:8,alignItems:'center',justifyContent:'center'},buttonText:{fontSize:14,fontWeight:'700',color:'white'},notice:{padding:14,backgroundColor:'#e5efff',borderRadius:12},option:{padding:15,backgroundColor:'white',borderRadius:12,borderWidth:1,borderColor:'transparent'},selected:{borderColor:'#0051d5',backgroundColor:'#eff4ff'},track:{height:8,backgroundColor:'#e6e8ea',borderRadius:8,overflow:'hidden'},fill:{height:8,backgroundColor:'#0051d5',borderRadius:8},
 assessmentHero:{backgroundColor:'#153b65',borderRadius:12,padding:18,gap:8, minHeight:160,justifyContent:'center'},
 heroTag:{alignSelf:'flex-start',overflow:'hidden',backgroundColor:'#d8f7e4',color:'#004d2a',fontSize:10,fontWeight:'700',paddingHorizontal:9,paddingVertical:4,borderRadius:12},
 infoBand:{backgroundColor:'#eceef0',borderRadius:12,padding:14,flexDirection:'row',gap:12},
 infoDot:{width:32,height:32,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:'#dbe1ff'},infoDotText:{color:'#0051d5',fontWeight:'700',fontSize:18},
 flex:{flex:1},sectionCaption:{fontSize:11,fontWeight:'700',letterSpacing:.5,color:'#73777f'},
 statsGrid:{flexDirection:'row',gap:10},statCard:{flex:1,backgroundColor:'white',borderRadius:12,padding:14,gap:6,minHeight:125},
 statIcon:{overflow:'hidden',alignSelf:'flex-start',backgroundColor:'#eceef0',color:'#0051d5',borderRadius:7,paddingHorizontal:8,paddingVertical:3,fontWeight:'700'},statValue:{fontSize:18,fontWeight:'700',color:'#002549'},
 warning:{backgroundColor:'#ffebea',borderRadius:12,padding:14,gap:5},warningTitle:{fontSize:13,color:'#ba1a1a',fontWeight:'700'},
 consent:{flexDirection:'row',alignItems:'flex-start',gap:10,paddingVertical:7},checkBox:{height:20,width:20,borderRadius:4,borderWidth:1,borderColor:'#b8bec6',alignItems:'center',justifyContent:'center'},checkBoxOn:{backgroundColor:'#0051d5',borderColor:'#0051d5'},checkMark:{fontSize:14,color:'white',fontWeight:'700'},
 questionProgress:{gap:6},spread:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},progressValue:{fontSize:12,color:'#0051d5',fontWeight:'700'},
 chips:{alignItems:'flex-start',gap:5},chip:{overflow:'hidden',backgroundColor:'white',borderRadius:20,paddingVertical:5,paddingHorizontal:10,color:'#002549',fontSize:12,fontWeight:'600'},chipGreen:{overflow:'hidden',backgroundColor:'#004d2a',color:'#a3f8bf',borderRadius:16,paddingVertical:4,paddingHorizontal:9,fontSize:10,fontWeight:'700'},
 questionCard:{backgroundColor:'white',borderRadius:16,padding:16,gap:16,borderTopWidth:4,borderTopColor:'#0051d5'},questionRow:{flexDirection:'row',alignItems:'flex-start',gap:12},numberBadge:{backgroundColor:'#002549',borderRadius:8,width:34,height:34,alignItems:'center',justifyContent:'center'},numberText:{color:'white',fontWeight:'700'},questionTitle:{fontSize:19,lineHeight:26,color:'#191c1e',fontWeight:'700'},questionHint:{backgroundColor:'#f2f4f6',borderRadius:8,padding:12},
 answerOption:{flexDirection:'row',alignItems:'center',gap:12,padding:14,backgroundColor:'white',borderRadius:12,borderWidth:1,borderColor:'transparent'},answerLetter:{width:34,height:34,borderRadius:17,alignItems:'center',justifyContent:'center',backgroundColor:'#eceef0'},answerLetterSelected:{backgroundColor:'#0051d5'},answerLetterText:{fontWeight:'700',color:'#43474f'},answerLetterTextSelected:{color:'white'},answerText:{fontSize:14,lineHeight:20,color:'#191c1e'},radio:{width:22,height:22,borderRadius:11,backgroundColor:'#eceef0',alignItems:'center',justifyContent:'center'},radioSelected:{backgroundColor:'#004d2a'},radioTick:{color:'#96f7b5',fontWeight:'700'},savedNotice:{alignSelf:'center',fontSize:11,color:'#73777f'},
 actionRow:{flexDirection:'row',gap:10},previousButton:{flex:1,height:48,borderRadius:8,backgroundColor:'#e6e8ea',alignItems:'center',justifyContent:'center'},previousText:{color:'#002549',fontWeight:'700'},nextButton:{flex:1,height:48,borderRadius:8,backgroundColor:'#0051d5',alignItems:'center',justifyContent:'center'},
 resultCard:{backgroundColor:'white',borderRadius:12,padding:18,alignItems:'center',gap:12},resultRing:{width:130,height:130,borderRadius:65,borderWidth:9,borderColor:'#0051d5',alignItems:'center',justifyContent:'center'},resultNumber:{fontSize:28,fontWeight:'700',color:'#002549'},resultCaption:{fontSize:10,fontWeight:'700',color:'#0051d5'},resultHeading:{fontSize:20,fontWeight:'700',color:'#002549'},resultDescription:{fontSize:13,lineHeight:19,color:'#43474f',textAlign:'center'},resultNotice:{backgroundColor:'#f2f4f6',padding:12,borderRadius:8,alignSelf:'stretch'},correct:{color:'#006d3b',fontWeight:'700',fontSize:11},incorrect:{color:'#ba1a1a',fontWeight:'700',fontSize:11}
});
