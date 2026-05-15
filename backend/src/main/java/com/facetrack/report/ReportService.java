package com.facetrack.report;

import com.facetrack.analytics.AnalyticsService;
import com.facetrack.analytics.StudentAnalyticsResponse;
import com.facetrack.student.StudentProfile;
import com.facetrack.student.StudentProfileRepository;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final AnalyticsService analyticsService;
    private final StudentProfileRepository profileRepository;

    public byte[] generateStudentReportPdf(Long studentId, String type) {
        StudentProfile profile = profileRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        List<StudentAnalyticsResponse> analytics = analyticsService.getStudentAnalytics(studentId);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(baos);
        PdfDocument pdfDoc = new PdfDocument(writer);
        Document document = new Document(pdfDoc);

        document.add(new Paragraph("Attendance Report: " + type.toUpperCase()));
        document.add(new Paragraph("Name: " + profile.getUser().getName()));
        document.add(new Paragraph("Roll Number: " + profile.getRollNumber()));
        document.add(new Paragraph("\n"));

        float[] columnWidths = {200F, 100F, 100F, 100F};
        Table table = new Table(columnWidths);
        table.addCell("Subject");
        table.addCell("Total Sessions");
        table.addCell("Attended");
        table.addCell("Percentage (%)");

        for (StudentAnalyticsResponse res : analytics) {
            table.addCell(res.getSubjectName());
            table.addCell(String.valueOf(res.getTotalSessions()));
            table.addCell(String.valueOf(res.getAttendedSessions()));
            table.addCell(String.format("%.2f", res.getAttendancePercentage()));
        }

        document.add(table);
        document.close();

        return baos.toByteArray();
    }
}
