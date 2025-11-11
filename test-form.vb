Public Class TestForm
    Inherits System.Windows.Forms.Form

    Private WithEvents btnSubmit As Button
    Private WithEvents txtName As TextBox

    Public Sub New()
        InitializeComponent()
    End Sub

    Private Sub InitializeComponent()
        Me.btnSubmit = New Button()
        Me.txtName = New TextBox()

        ' btnSubmit
        Me.btnSubmit.Location = New Point(100, 50)
        Me.btnSubmit.Name = "btnSubmit"
        Me.btnSubmit.Size = New Size(75, 23)
        Me.btnSubmit.Text = "Submit"

        ' txtName
        Me.txtName.Location = New Point(100, 20)
        Me.txtName.Name = "txtName"
        Me.txtName.Size = New Size(200, 20)

        ' TestForm
        Me.Controls.Add(Me.btnSubmit)
        Me.Controls.Add(Me.txtName)
        Me.Name = "TestForm"
        Me.Text = "Test Form"
    End Sub

    Private Sub btnSubmit_Click(sender As Object, e As EventArgs) Handles btnSubmit.Click
        MessageBox.Show("Hello, " & txtName.Text)
    End Sub
End Class
